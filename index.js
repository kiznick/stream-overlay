const axios = require('axios').default;
const { uuid } = require('uuidv4')
const app = require('express')()
const http = require('http').Server(app)
const io = require('socket.io')(http)
const port = process.env.PORT || 3000

const low = require('lowdb')
const FileSync = require('lowdb/adapters/FileSync')

var control_password = 'kiznick'
var advance_control_password = '192547'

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
        },
        agent: {
            A1: null,
            A2: null,
            A3: null,
            A4: null,
            A5: null,
            B1: null,
            B2: null,
            B3: null,
            B4: null,
            B5: null,
        }
    },
    banner: {
        banner: null,
        duration: null,
    }
}).write()

const db_mapveto = low(new FileSync('./data/overlay/mapveto.json'))
db_mapveto.defaults({
    map: []
}).write()

const db_agent = low(new FileSync('./data/overlay/agent.json'))
db_agent.defaults({
    agents: []
}).write()

const db_team = low(new FileSync('./data/overlay/team.json'))
db_team.defaults({
    teams: {
        1: {
            name: 'DekdeeEsport',
            logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137297433473024/dekdeeesport-dde.png?ex=65a7fb60&is=65958660&hm=43ac800f7d95396975f4353d9b5494e23eb3fdb024930eec3c686a4bfb8c315e&=&format=webp&quality=lossless&width=936&height=936',
            white_logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137297433473024/dekdeeesport-dde.png?ex=65a7fb60&is=65958660&hm=43ac800f7d95396975f4353d9b5494e23eb3fdb024930eec3c686a4bfb8c315e&=&format=webp&quality=lossless&width=936&height=936',
        },
        2: {
            name: 'YUMYUM',
            logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137298008084581/yunyun-yun.jpg?ex=65a7fb60&is=65958660&hm=c05b13afcb35b9104c0676b92c8b65ebf805254926ff715f36f1f37772b199b4&=&format=webp&width=936&height=936',
            white_logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137298008084581/yunyun-yun.jpg?ex=65a7fb60&is=65958660&hm=c05b13afcb35b9104c0676b92c8b65ebf805254926ff715f36f1f37772b199b4&=&format=webp&width=936&height=936',
        },
        3: {
            name: 'BIG BOM',
            logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137298343641189/bigberm-big.jpeg?ex=65a7fb60&is=65958660&hm=6ad49f34fe702cacac8ef00db83ed0166fe879433e9df2b1e07b6de08946b8ca&=&format=webp&width=936&height=936',
            white_logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137298343641189/bigberm-big.jpeg?ex=65a7fb60&is=65958660&hm=6ad49f34fe702cacac8ef00db83ed0166fe879433e9df2b1e07b6de08946b8ca&=&format=webp&width=936&height=936',
        },
        4: {
            name: 'DEN TEAM',
            logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137298687570084/den.jpeg?ex=65a7fb60&is=65958660&hm=dd9c323b997c4b3a65f10510252d62fee4db67875f68e9367548b5341063deb9&=&format=webp&width=944&height=936',
            white_logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137298687570084/den.jpeg?ex=65a7fb60&is=65958660&hm=dd9c323b997c4b3a65f10510252d62fee4db67875f68e9367548b5341063deb9&=&format=webp&width=944&height=936',
        },
        5: {
            name: 'TTT',
            logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137299044077568/ttt.png?ex=65a7fb60&is=65958660&hm=c8bd72aa4c81015c04e2faaea26a38167c6a9d24b97bbbd10d19b49cf5ca8cd8&=&format=webp&quality=lossless&width=936&height=936',
            white_logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137299044077568/ttt.png?ex=65a7fb60&is=65958660&hm=c8bd72aa4c81015c04e2faaea26a38167c6a9d24b97bbbd10d19b49cf5ca8cd8&=&format=webp&quality=lossless&width=936&height=936',
        },
        6: {
            name: 'play for MOM',
            logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137299425771560/playformom-pfm.png?ex=65a7fb61&is=65958661&hm=a82edbdea3c99417dbeb9f43c8f0941c8d27e3d5e7ec512cf85ec4718185ada0&=&format=webp&quality=lossless&width=936&height=936',
            white_logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137299425771560/playformom-pfm.png?ex=65a7fb61&is=65958661&hm=a82edbdea3c99417dbeb9f43c8f0941c8d27e3d5e7ec512cf85ec4718185ada0&=&format=webp&quality=lossless&width=936&height=936',
        },
        7: {
            name: 'YingMaiDon',
            logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137299878752346/yingmaidon-ymd.png?ex=65a7fb61&is=65958661&hm=91aab44f37e3672d3788d6474f7676166e90d17251c20b848c7c9e75b34fa426&=&format=webp&quality=lossless&width=936&height=936',
            white_logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137299878752346/yingmaidon-ymd.png?ex=65a7fb61&is=65958661&hm=91aab44f37e3672d3788d6474f7676166e90d17251c20b848c7c9e75b34fa426&=&format=webp&quality=lossless&width=936&height=936',
        },
        8: {
            name: 'ODM',
            logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137300298174525/odinmaster-odm.jpg?ex=65a7fb61&is=65958661&hm=f678e856253d678e64291f71bc1d0f3802957b62e1a770a772652664da796df8&=&format=webp&width=730&height=936',
            white_logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137300298174525/odinmaster-odm.jpg?ex=65a7fb61&is=65958661&hm=f678e856253d678e64291f71bc1d0f3802957b62e1a770a772652664da796df8&=&format=webp&width=730&height=936',
        },
        9: {
            name: 'NOK',
            logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137300625342624/NOK.png?ex=65a7fb61&is=65958661&hm=cd3c2331629f464ebaf84c8738c0a0d0f17900be0be7a89d735b36ce384d9c96&=&format=webp&quality=lossless&width=936&height=936',
            white_logo: 'https://media.discordapp.net/attachments/1087337921188737086/1192137300625342624/NOK.png?ex=65a7fb61&is=65958661&hm=cd3c2331629f464ebaf84c8738c0a0d0f17900be0be7a89d735b36ce384d9c96&=&format=webp&quality=lossless&width=936&height=936',
        },
    }
}).write()

const default_disable_map = [
    'ee613ee9-28b7-4beb-9666-08db13bb2244', // The Range
    '5914d1e0-40c4-cfdd-6b88-eba06347686c', // The Range V2
    '690b3ed2-4dff-945b-8223-6da834e30d24', // District
    '12452a9d-48c3-0b02-e7eb-0381c3520404', // Kasbah
    '2c09d728-42d5-30d8-43dc-96a05cc7ee9d', // Drift
    'de28aa9b-4cbe-1003-320e-6cb3ec309557', // Piazza
    '1f10dab3-4294-3827-fa35-c2aa00213cf3', // Basic Training
	'a9009649-421f-d5d5-f80c-0cbe02c125bb', // Skirmish A
	'a38a3f9a-4042-844c-8970-a3ac2f7ce93d', // Skirmish B
	'a264de0f-4a04-9c78-c97a-a6b192ce6e86', // Skirmish C
	'4490f1d6-4818-bf5f-9b3a-9c9a8dbb52ed', // Skirmish D
	'd6336a5a-428f-c591-98db-c8a291159134', // Glitch
	'dd3a1cd9-41b1-50ea-3bd6-a7bb3c5978bd', // Gauntlet
]

function valorant_get_map() {
    axios.get('https://valorant-api.com/v1/maps').then(function (response) {
        if (response.data.status == 200) {

            const sorted = response.data.data.sort((a, b) => a.displayName.localeCompare(b.displayName))

            sorted.map((value) => {
                db_mapveto.get('map').push({
                    uuid: value.uuid,
                    displayName: value.displayName,
                    coordinates: value.coordinates,
                    displayIcon: value.displayIcon,
                    listViewIcon: value.listViewIcon,
                    splash: value.splash,
                    status: (default_disable_map.includes(value.uuid)) ? 'disable' : 'enable'
                }).write()
            })

        }
    }).catch(function (error) {
        console.log(error)
    })
}

valorant_get_map()

function valorant_get_agent() {
    axios.get('https://valorant-api.com/v1/agents?isPlayableCharacter=true&language=th-TH').then(function (response) {
        if (response.data.status == 200) {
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

overlay_agent.on('connection', async (socket) => {
    console.log('connected')

    await Promise.all([
        socket.emit('team_data', db.get('overlay.team').value()),

        overlay_agent.emit('agent_update', {
            agent: db_agent.get('agents').value()
        })
    ])

    socket.emit('agent_select', db.get('overlay.agent').value())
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

control.on('connection', async (socket) => {
    console.log('connected')

    socket.emit('team_data', db_team)
    socket.emit('overlay_setting', db)
    socket.emit('map_data', db_mapveto)
    await socket.emit('agent_data', db_agent)
    await socket.emit('agent_select', db.get('overlay.agent').value())

    socket.on('team_manage', async (data) => {
        console.log(data, uuid())
        if (data.action == 'create') {
            await db_team.get('teams').set(uuid(), {
                name: data.name,
                logo: data.logo,
                white_logo: data.white_logo,
            }).write()
        } else if (data.action == 'update') {
            await db_team.get('teams').set(data.id, {
                name: data.name,
                logo: data.logo,
                white_logo: data.white_logo,
            }).write()

            overlay_agent.emit('team_data', db.get('overlay.team').value())
        } else if (data.action == 'delete') {
            await db_team.get('teams').unset(data.id).write()
        }

        socket.emit('team_data', db_team)
    })

    socket.on('agent_select', async (data) => {
        console.log(data)

        await db.get('overlay').get('agent').set(data.position, data.agent).write()

        overlay_agent.emit('agent_select', db.get('overlay.agent').value())
        socket.emit('agent_select', db.get('overlay.agent').value())
    })

    socket.on('banner', (data) => {
        db.get('banner').assign({
            banner: data.banner || null,
            duration: data.duration || null,
        }).write()

        overlay_ingame.emit('banner', data)
        control.emit('overlay_setting', db)
        kiznick.emit('overlay_setting', db)

        if (data.duration) {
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

    // socket.on('mc_badge', (data) => {
    //     console.log(data)
    //     overlay_mc.emit('mc_badge', data)
    // })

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

        if (data.field == 'name') {
            db.get('overlay').get('tournament').assign({ name: data.value }).write()
        } else if (data.field == 'type') {
            db.get('overlay').get('tournament').assign({ type: data.value }).write()
        } else if (data.field == 'event_logo') {
            db.get('overlay').assign({ event_logo: data.value }).write()
        } else if (data.field == 'display') {

            if (![true, false].includes(data.value)) return

            db.get('overlay').assign({ display: data.value }).write()
        }

        overlay_ingame.emit('overlay_setting', db)
        control.emit('overlay_setting', db)
    })

    socket.on('select_team', (data) => {
        console.log(data)
        if (!['A', 'B'].includes(data.team)) return

        db.get('overlay').get('team').get(data.team).assign({
            ...data.data,
            score: data.score
        }).write()

        db.assign({
            round: 0
        }).write()

        let disable_map = db_mapveto.get('map').filter({ 'status': 'disable' }).map('uuid').value()

        db_mapveto.get('map').each((map) => { map.status = 'enable' }).write()

        for (const uuid of disable_map) {
            db_mapveto.get('map').find({ uuid: uuid }).assign({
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
        overlay_agent.emit('team_data', db.get('overlay.team').value())
    })

    // socket.on('credit', (data) => {
    //     overlay_credit.emit('credit', {})
    // })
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

        if (data.duration) {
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
        if (!data.target) return

        if (data.target == 'agent') {
            overlay_agent.emit('reload')
        } else if (data.target == 'mapveto') {
            overlay_mapveto.emit('reload')
        } else if (data.target == 'ingame') {
            overlay_ingame.emit('reload')
        } else if (data.target == 'control') {
            control.emit('reload')
        } else if (data.target == 'mc') {
            overlay_mc.emit('reload')
        } else if (data.target == 'all') {
            overlay_agent.emit('reload')
            overlay_mapveto.emit('reload')
            overlay_ingame.emit('reload')
            overlay_mc.emit('reload')
            control.emit('reload')
        }
    })

    socket.on('set_round', (data) => {
        if (!data.round) return

        db.assign({
            round: data.round
        }).write()

        control.emit('overlay_setting', db)
    })

    socket.on('control_password', (data) => {
        if (!data.password) return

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
