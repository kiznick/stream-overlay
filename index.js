const app = require('express')()
const http = require('http').Server(app)
const io = require('socket.io')(http)
const port = process.env.PORT || 3000

const low = require('lowdb')
const FileSync = require('lowdb/adapters/FileSync')
 
const db = low(new FileSync('./data/ingame_overlay.json'))
db.defaults(
    {
        round: 1,
        pause: {
            isPaused: false,
            reason: null,
            team_logo: null,
        },
        overlay: {
            display: true,
            teamA: {
                name: null,
                logo: null,
                score: null,
            },
            teamB: {
                name: null,
                logo: null,
                score: null,
            },
            event_logo: null,
            tournament: {
                name: null,
                type: null,
            }
        }
    }
).write()

/*
const killfeed = io.of('/killfeed')
app.get('/killfeed', (req, res) => {
    res.sendFile(__dirname + '/public/killfeed.html')
})

killfeed.on('connection', (socket) => {
    console.log('connected')
    socket.on('show', (msg) => {
        console.log('emit')
        killfeed.emit('show', msg)
    })

    socket.on('reload', (msg) => {
        console.log('reload')
        killfeed.emit('reload')
    })
})

const alert = io.of('/alert')
app.get('/alert', (req, res) => {
    res.sendFile(__dirname + '/public/alert.html')
})

alert.on('connection', (socket) => {
    console.log('connected')
    socket.on('show', (msg) => {
        console.log('emit')
        alert.emit('show', msg)
    })

    socket.on('reload', (msg) => {
        console.log('reload')
        alert.emit('reload')
    })
})

const transcript = io.of('/transcript')
app.get('/transcript', (req, res) => {
    res.sendFile(__dirname + '/public/transcript.html');
})

transcript.on('connection', (socket) => {
    console.log('connected')
    socket.on('show', (msg) => {
        console.log(msg)
        transcript.emit('show', msg)
    })

    socket.on('reload', (msg) => {
        console.log('reload')
        transcript.emit('reload')
    })

    socket.on('exit', (msg) => {
        console.log('exit')
        transcript.emit('exit')
    })
})
*/

const ingame_overlay = io.of('/ingame_overlay')
app.get('/ingame_overlay', (req, res) => {
    res.sendFile(__dirname + '/public/ingame_overlay.html')
})

ingame_overlay.on('connection', (socket) => {
    console.log('connected')
    ingame_overlay.emit('overlay_setting', db)

    socket.on('round_win', (msg) => {
        console.log(msg)
        ingame_overlay.emit('round_win', msg)
    })

    socket.on('show', (msg) => {
        console.log(msg)
        ingame_overlay.emit('show', msg)
    })

    socket.on('reload', (msg) => {
        console.log('reload')
        ingame_overlay.emit('reload')
    })

    socket.on('exit', (msg) => {
        console.log('exit')
        ingame_overlay.emit('exit')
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

    socket.on('banner', (data) => {
        ingame_overlay.emit('banner', data)
    })

    socket.on('round_win', (data) => {
        db.assign({ 
            round: data.round
        }).write()
        ingame_overlay.emit('round_win', data)
        socket.broadcast.emit('overlay_setting', db)
    })

    socket.on('pause', (data) => {
        db.get('pause').assign({ 
            isPaused: (data.reason == 'Unpause') ? false : true,
            reason: data.reason || null,
            team_logo: data.team_logo || null
        }).write()

        ingame_overlay.emit('pause', data)
        socket.broadcast.emit('overlay_setting', db)
    })

    socket.on('overlay_setting', (data) => {
        console.log(data)

        if(data.action && data.action == 'select_team') {
            if(data.team == 'A') {
                db.get('overlay').get('teamA').assign({
                    name: data.name,
                    logo: data.logo,
                    score: data.score
                }).write()
            } else if(data.team == 'B') {
                db.get('overlay').get('teamB').assign({
                    name: data.name,
                    logo: data.logo,
                    score: data.score
                }).write()
            }
        } else if(data.field == 'name') {
            db.get('overlay').get('tournament').assign({ name: data.value }).write()
        } else if(data.field == 'type') {
            db.get('overlay').get('tournament').assign({ type: data.value }).write()
        } else if(data.field == 'event_logo') {
            db.get('overlay').assign({ event_logo: data.value }).write()
        } else if(data.field == 'display') {
            db.get('overlay').assign({ display: data.value }).write()
        }

        ingame_overlay.emit('overlay_setting', db)
        socket.broadcast.emit('overlay_setting', db)
    })
})

const test = io.of('/test')
test.on('connection', (socket) => {
    socket.on("disconnect", (reason) => {
        console.log(socket.id)
    })
})

app.get('/animate.min.css', (req, res) => {
    res.sendFile(__dirname + '/public/animate.min.css')
})

http.listen(port, () => {
    console.log(`Socket.IO server running at http://localhost:${port}/`)
})
