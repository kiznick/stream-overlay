const axios = require('axios').default;

const app = require('express')()
const http = require('http').Server(app)
const io = require('socket.io')(http)
const port = process.env.PORT || 3000

const low = require('lowdb')
const FileSync = require('lowdb/adapters/FileSync')
 
const db = low(new FileSync('./data/overlay/ingame.json'))
db.defaults({
    round: null,
    pause: {
        isPaused: false,
        reason: null,
        team: null,
    },
    overlay: {
        display: true,
        team: {
            A: {
                id: null,
                group: null,
                name: null,
                logo: null,
                white_logo: null,
                score: null,
            },
            B: {
                id: null,
                group: null,
                name: null,
                logo: null,
                white_logo: null,
                score: null,
            }
        },
        event_logo: null,
        tournament: {
            name: null,
            type: null,
        }
    }
}).write()

const db_mapveto = low(new FileSync('./data/overlay/mapveto.json'))
db_mapveto.setState({
    map: []
}).write()

const default_disable_map = [
    'ee613ee9-28b7-4beb-9666-08db13bb2244', // The Range
    'd960549e-485c-e861-8d71-aa9d1aed12a2', // Split
]

function valorant_get_map() {
    axios.get('https://valorant-api.com/v1/maps').then(function (response) {
        if(response.data.status == 200) {
            const disable_map = db_mapveto.get('disable_map').value()
            for (const [k, v] of Object.entries(response.data.data)) {
                db_mapveto.get('map').push({
                    uuid: v.uuid,
                    displayName: v.displayName,
                    coordinates: v.coordinates,
                    displayIcon: v.displayIcon,
                    listViewIcon: v.listViewIcon,
                    splash: v.splash,
                    status: (default_disable_map.includes(v.uuid)) ? 'disable' : 'enable'
                }).write()
            }

        }
    }).catch(function (error) {
        console.log(error)
    })
}

valorant_get_map()

const overlay_ingame = io.of('/overlay/ingame')
app.get('/overlay/ingame', (req, res) => {
    res.sendFile(__dirname + '/public/overlay/ingame.html')
})

overlay_ingame.on('connection', (socket) => {
    console.log('connected')
    overlay_ingame.emit('overlay_setting', db)
})

const overlay_mapveto = io.of('/overlay/mapveto')
app.get('/overlay/mapveto', (req, res) => {
    res.sendFile(__dirname + '/public/overlay/mapveto.html')
})

overlay_mapveto.on('connection', (socket) => {
    console.log('connected')

    overlay_mapveto.emit('map_update', {
        map: db_mapveto.get('map').value(),
        team: db.get('overlay.team').value()
    })
})

const control = io.of('/control')
app.get('/control', (req, res) => {
    res.sendFile(__dirname + '/public/control.html')
})

control.use((socket, next) => {
    const password = socket.handshake.auth.password
    if (password == 'kiznick') {
        next()
    } else {
        next(new Error('Password Incorrect.'))
    }
})

control.on('connection', (socket) => {
    console.log('connected')

    socket.emit('overlay_setting', db)
    socket.emit('map_data', db_mapveto)

    socket.on('banner', (data) => {
        overlay_ingame.emit('banner', data)
    })

    socket.on('round_win', (data) => {
        db.assign({ 
            round: data.round
        }).write()
        overlay_ingame.emit('round_win', data)
        socket.broadcast.emit('overlay_setting', db)
    })

    socket.on('map_select', (data) => {
        db_mapveto.get('map').find({ uuid: data.map }).assign({ 
            status: data.status
        }).write()

        overlay_mapveto.emit('map_select', {
            map: data.map,
            status: data.status
        })
        socket.broadcast.emit('map_data', db_mapveto)
    })

    socket.on('pause', (data) => {
        db.get('pause').assign({ 
            isPaused: (data.reason == 'Unpause') ? false : true,
            reason: data.reason || null,
            team: data.team || null
        }).write()

        overlay_ingame.emit('pause', data)
        socket.broadcast.emit('overlay_setting', db)
    })

    socket.on('overlay_setting', (data) => {

        console.log(data)

        if(data.field == 'name') {
            db.get('overlay').get('tournament').assign({ name: data.value }).write()
        } else if(data.field == 'type') {
            db.get('overlay').get('tournament').assign({ type: data.value }).write()
        } else if(data.field == 'event_logo') {
            db.get('overlay').assign({ event_logo: data.value }).write()
        } else if(data.field == 'display') {

            if(![true, false].includes(data.value)) return

            db.get('overlay').assign({ display: data.value }).write()
        }

        overlay_ingame.emit('overlay_setting', db)
        socket.broadcast.emit('overlay_setting', db)
    })

    socket.on('select_team', (data) => {
        if(!['A', 'B'].includes(data.team)) return

        db.get('overlay').get('team').get(data.team).assign({
            ...data.data,
            score: data.score
        }).write()

        let disable_map = db_mapveto.get('map').filter({'status': 'disable'}).map('uuid').value()

        db_mapveto.get('map').each((map) => {map.status = 'enable'}).write()

        for (const uuid of disable_map) {
            db_mapveto.get('map').find({uuid: uuid}).assign({
                status: 'disable'
            }).write()
        }
        
        console.log(disable_map)

        overlay_ingame.emit('overlay_setting', db)
        overlay_mapveto.emit('map_update', {
            map: db_mapveto.get('map').value(),
            team: db.get('overlay.team').value()
        })
        socket.broadcast.emit('map_data', db_mapveto)
        socket.broadcast.emit('overlay_setting', db)
    })
})

const test = io.of('/test')
test.on('connection', (socket) => {
    socket.on("disconnect", (reason) => {
        console.log(socket.id)
    })
})

http.listen(port, () => {
    console.log(`Socket.IO server running at http://localhost:${port}/`)
})
