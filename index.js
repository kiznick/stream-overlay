const axios = require('axios').default;

const app = require('express')()
const http = require('http').Server(app)
const io = require('socket.io')(http)
const port = process.env.PORT || 3000

const low = require('lowdb')
const FileSync = require('lowdb/adapters/FileSync')
 
var control_password = 'kiznick'
var advance_control_password = 'DkaTzET4'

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
    },
    banner: {
        banner: null,
        duration: null,
    }
}).write()

const db_mapveto = low(new FileSync('./data/overlay/mapveto.json'))
db_mapveto.setState({
    map: []
}).write()

const db_agent = low(new FileSync('./data/overlay/agent.json'))
db_agent.setState({
    agents: []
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

function valorant_get_agent() {
    axios.get('https://valorant-api.com/v1/agents?isPlayableCharacter=true&language=th-TH').then(function (response) {
        if(response.data.status == 200) {
            //db_agent.get('agents').assign(response.data.data).write()
            for (const [k, v] of Object.entries(response.data.data)) {
                db_agent.get('agents').push({
                    uuid: v.uuid,
                    displayName: v.displayName,
                    description: v.description,
                    displayIcon: v.displayIcon,
                    fullPortrait: v.fullPortrait,
                }).write()
            }
        }
    }).catch(function (error) {
        console.log(error)
    })
}

valorant_get_agent()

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

const overlay_agent = io.of('/overlay/agent')
app.get('/overlay/agent', (req, res) => {
    res.sendFile(__dirname + '/public/overlay/agent.html')
})

overlay_agent.on('connection', (socket) => {
    console.log('connected')

    overlay_agent.emit('agent_update', {
        agent: db_agent.get('agents').value()
    })
})

const overlay_mc = io.of('/overlay/mc')
app.get('/overlay/mc', (req, res) => {
    res.sendFile(__dirname + '/public/overlay/mc.html')
})

overlay_mc.on('connection', (socket) => {
    console.log('connected')
})

const control = io.of('/control')
app.get('/control', (req, res) => {
    res.sendFile(__dirname + '/public/control.html')
})

control.use((socket, next) => {
    const password = socket.handshake.auth.password
    if (password == control_password) {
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
        db.get('banner').assign({ 
            banner: data.banner || null,
            duration: data.duration || null,
        }).write()

        overlay_ingame.emit('banner', data)
        control.emit('overlay_setting', db)
        kiznick.emit('overlay_setting', db)

        if(data.duration) {
            setTimeout(() => {
                db.get('banner').assign({
                    banner: null,
                    duration: null,
                }).write()

                overlay_ingame.emit('banner', {
                    banner: null,
                    duration: null,
                })
                control.emit('overlay_setting', db)
                kiznick.emit('overlay_setting', db)
            }, data.duration * 1000)
        }
    })

    socket.on('round_win', (data) => {
        db.assign({ 
            round: data.round
        }).write()
        
        overlay_ingame.emit('round_win', data)
        control.emit('overlay_setting', db)
        kiznick.emit('overlay_setting', db)
    })

    socket.on('map_select', (data) => {
        db_mapveto.get('map').find({ uuid: data.map }).assign({ 
            status: data.status
        }).write()

        overlay_mapveto.emit('map_select', {
            map: data.map,
            status: data.status
        })
        control.emit('map_data', db_mapveto)
    })
    
    socket.on('mc_badge', (data) => {
        console.log(data)
        overlay_mc.emit('mc_badge', data)
    })

    socket.on('pause', (data) => {
        db.get('pause').assign({ 
            isPaused: (data.reason == 'Unpause') ? false : true,
            reason: data.reason || null,
            team: data.team || null
        }).write()

        overlay_ingame.emit('pause', data)
        control.emit('overlay_setting', db)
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
        control.emit('overlay_setting', db)
    })

    socket.on('select_team', (data) => {
        console.log(data)
        if(!['A', 'B'].includes(data.team)) return

        db.get('overlay').get('team').get(data.team).assign({
            ...data.data,
            score: data.score
        }).write()

        db.assign({ 
            round: 0
        }).write()

        let disable_map = db_mapveto.get('map').filter({'status': 'disable'}).map('uuid').value()

        db_mapveto.get('map').each((map) => {map.status = 'enable'}).write()

        for (const uuid of disable_map) {
            db_mapveto.get('map').find({uuid: uuid}).assign({
                status: 'disable'
            }).write()
        }
        overlay_ingame.emit('overlay_setting', db)
        overlay_mapveto.emit('map_update', {
            map: db_mapveto.get('map').value(),
            team: db.get('overlay.team').value()
        })
        control.emit('map_data', db_mapveto)
        control.emit('overlay_setting', db)
        kiznick.emit('overlay_setting', db)
    })

    socket.on('credit', (data) => {
        overlay_credit.emit('credit', {})
    })
})

const kiznick = io.of('/kiznick')
app.get('/kiznick', (req, res) => {
    res.sendFile(__dirname + '/public/kiznick.html')
})

kiznick.use((socket, next) => {
    const password = socket.handshake.auth.password
    if (password == advance_control_password) {
        next()
    } else {
        next(new Error('Password Incorrect.'))
    }
})

kiznick.on('connection', (socket) => {
    console.log('kiznick connected')

    socket.emit('overlay_setting', db)

    socket.on('banner', (data) => {
        db.get('banner').assign({ 
            banner: data.banner || null,
            duration: data.duration || null,
        }).write()

        overlay_ingame.emit('banner', data)
        control.emit('overlay_setting', db)
        kiznick.emit('overlay_setting', db)

        if(data.duration) {
            setTimeout(() => {
                db.get('banner').assign({
                    banner: null,
                    duration: null,
                }).write()

                overlay_ingame.emit('banner', {
                    banner: null,
                    duration: null,
                })
                control.emit('overlay_setting', db)
                kiznick.emit('overlay_setting', db)
            }, data.duration * 1000)
        }
    })

    socket.on('reload', (data) => {
        if(!data.target) return

        if(data.target == 'agent') {
            overlay_agent.emit('reload')
        } else if(data.target == 'mapveto') {
            overlay_mapveto.emit('reload')
        } else if(data.target == 'ingame') {
            overlay_ingame.emit('reload')
        } else if(data.target == 'control') {
            control.emit('reload')
        } else if(data.target == 'mc') {
            overlay_mc.emit('reload')
        } else if(data.target == 'all') {
            overlay_agent.emit('reload')
            overlay_mapveto.emit('reload')
            overlay_ingame.emit('reload')
            overlay_mc.emit('reload')
            control.emit('reload')
        }
    })

    socket.on('set_round', (data) => {
        if(!data.round) return

        db.assign({ 
            round: data.round
        }).write()
        
        control.emit('overlay_setting', db)
    })

    socket.on('control_password', (data) => {
        if(!data.password) return

        control_password = data.password
    })

    socket.on('rainbow', (data) => {
        overlay_credit.emit('rainbow', {})
    })
})

const overlay_credit = io.of('/overlay/credit')
app.get('/overlay/credit', (req, res) => {
    res.sendFile(__dirname + '/public/overlay/credit.html')
})

app.get('/overlay/caster', (req, res) => {
    res.sendFile(__dirname + '/public/overlay/caster.html')
})

http.listen(port, () => {
    console.log(`Socket.IO server running at http://localhost:${port}/`)
})
