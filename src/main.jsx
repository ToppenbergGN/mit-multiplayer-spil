import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createClient } from '@supabase/supabase-js'
import { ArrowLeft, Check, Clock3, Copy, Crown, Gamepad2, Link2, LoaderCircle, Monitor, Play, Settings, Smartphone, Trophy, Users, X } from 'lucide-react'
import './styles.css'

const QUESTIONS = [
  { category:'LIBERALISME', emoji:'🗽', q:'Hvad er liberalismens vigtigste politiske værdi?', options:['At individet skal have frihed','At staten skal styre alt','At traditioner aldrig må ændres','At alle skal have samme indkomst'], correct:0, explain:'Liberalismen sætter individets frihed og rettigheder i centrum.' },
  { category:'SOCIALISME', emoji:'🚩', q:'Hvad vil socialismen typisk mindske?', options:['Fællesskab','Økonomisk ulighed','Offentlig velfærd','Arbejdernes rettigheder'], correct:1, explain:'Socialismen ønsker mindre økonomisk ulighed og en mere lige fordeling.' },
  { category:'KONSERVATISME', emoji:'🏛️', q:'Hvad lægger konservatismen især vægt på?', options:['At rive alle institutioner ned','At staten aldrig må eksistere','Traditioner, stabilitet og gradvise ændringer','At alle beslutninger tages på TikTok'], correct:2, explain:'Konservatismen værner om traditioner og ønsker typisk gradvise forandringer.' },
  { category:'LIBERALISME', emoji:'💸', q:'Hvilken økonomisk idé forbindes ofte med liberalismen?', options:['Fri konkurrence og privat ejendomsret','Total statslig planlægning','Forbud mod private virksomheder','At penge ikke findes'], correct:0, explain:'Klassisk liberalisme fremhæver markedsøkonomi, privat ejendomsret og konkurrence.' },
  { category:'SOCIALISME', emoji:'🤝', q:'Hvad betyder solidaritet i socialistisk tankegang?', options:['Enhver er sig selv nærmest','At stærke hjælper svage, og man tager ansvar i fællesskab','At kun de rigeste bestemmer','At man aldrig samarbejder'], correct:1, explain:'Solidaritet handler om fælles ansvar og støtte mellem mennesker.' },
  { category:'KONSERVATISME', emoji:'🧱', q:'Hvordan ser konservatismen ofte på samfundsforandringer?', options:['Alt skal ændres på én dag','Forandringer bør ske forsigtigt og gradvist','Ingen regler må findes','Historien skal slettes'], correct:1, explain:'Konservative foretrækker ofte gradvise reformer frem for revolutionære ændringer.' },
  { category:'LIBERALISME', emoji:'🧠', q:'Hvad betyder personlig frihed i liberalismen?', options:['At individet skal have mulighed for selv at vælge','At staten bestemmer ens uddannelse og job','At ingen må eje noget','At alle skal mene det samme'], correct:0, explain:'Personlig frihed betyder, at mennesker i vid udstrækning selv bestemmer over deres liv.' },
  { category:'SOCIALISME', emoji:'🏭', q:'Hvilket udsagn passer bedst til socialismen?', options:['Markedet løser altid alle problemer','Fællesskabet og økonomisk lighed er vigtige mål','Traditioner må aldrig udfordres','Kun individets frihed tæller'], correct:1, explain:'Socialismen prioriterer fællesskab, solidaritet og økonomisk lighed.' },
  { category:'KONSERVATISME', emoji:'👑', q:'Hvilken rolle kan traditioner have ifølge konservatismen?', options:['De er værdiløse','De skaber sammenhæng og stabilitet','De skal altid forbydes','De bestemmer prisen på alt'], correct:1, explain:'Traditioner ses ofte som erfaringer, der binder samfundet sammen.' },
  { category:'FINAL BOSS', emoji:'🧩', q:'En politiker vil både beskytte traditioner, bevare markedsøkonomi og sikre et socialt sikkerhedsnet. Hvad viser det?', options:['Ideologier kan kombineres i praksis','Alle ideologier er identiske','Politik handler kun om memes','Det er umuligt at føre politik'], correct:0, explain:'Politiske partier og politikere kombinerer ofte elementer fra flere ideologier.' },
]

const DEFAULT_CONFIG = {
  url: 'https://wifntuufkxkuahktzcnf.supabase.co',
  key: 'sb_publishable_R9-5Nc4whypYiy_YH7Scgg_Vf1R-xoF'
}
const getSavedConfig = () => {
  try { return { ...DEFAULT_CONFIG, ...JSON.parse(localStorage.getItem('quiz-supabase') || '{}') } }
  catch { return DEFAULT_CONFIG }
}
const makeClient = (url, key) => createClient(url, key, { auth:{ persistSession:false, autoRefreshToken:false } })
const cleanCode = value => value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0,6)
const makeCode = () => Math.random().toString(36).slice(2,8).toUpperCase()
const formatTime = seconds => `${Math.max(0, seconds)}s`

function App() {
  const [config, setConfig] = useState(getSavedConfig)
  const [url, setUrl] = useState(getSavedConfig().url || import.meta.env.VITE_SUPABASE_URL || '')
  const [key, setKey] = useState(getSavedConfig().key || import.meta.env.VITE_SUPABASE_ANON_KEY || '')
  const [client, setClient] = useState(null)
  const [page, setPage] = useState('home')
  const [roomCode, setRoomCode] = useState('')
  const [room, setRoom] = useState(null)
  const [players, setPlayers] = useState([])
  const [answers, setAnswers] = useState([])
  const [questions, setQuestions] = useState([])
  const [reveal, setReveal] = useState(null)
  const [player, setPlayer] = useState(null)
  const [name, setName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [selected, setSelected] = useState(null)
  const [remaining, setRemaining] = useState(20)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showSettings, setShowSettings] = useState(false)

  useEffect(() => {
    if (config.url && config.key) {
      try { setClient(makeClient(config.url, config.key)) } catch { setClient(null) }
    }
  }, [config])

  const currentQuestion = questions[room?.question_index ?? 0]
  const currentAnswers = useMemo(() => answers.filter(a => a.question_index === room?.question_index), [answers, room?.question_index])
  const answeredIds = new Set(currentAnswers.map(a => a.player_id))
  const isHost = page === 'host'
  const isFinished = room?.status === 'finished'

  const loadRoomData = async code => {
    const [r,p,a,q] = await Promise.all([
      client.from('rooms').select('*').eq('code', code).single(),
      client.from('players').select('*').eq('room_code', code).order('joined_at'),
      client.from('answers').select('*').eq('room_code', code),
      client.from('questions').select('*').order('position')
    ])
    if (r.error) throw r.error
    if (p.error) throw p.error
    if (a.error) throw a.error
    if (q.error) throw q.error
    setRoom(r.data); setPlayers(p.data || []); setAnswers(a.data || []); setQuestions(q.data || [])
  }

  useEffect(() => {
    if (!client || !roomCode) return
    let alive = true
    loadRoomData(roomCode).catch(e => alive && setError(e.message))
    const channel = client.channel(`room-${roomCode}`)
      .on('postgres_changes',{event:'*',schema:'public',table:'rooms',filter:`code=eq.${roomCode}`},payload => { if (alive && payload.new) setRoom(payload.new) })
      .on('postgres_changes',{event:'*',schema:'public',table:'players',filter:`room_code=eq.${roomCode}`},() => { if (alive) client.from('players').select('*').eq('room_code',roomCode).order('joined_at').then(({data}) => alive && setPlayers(data || [])) })
      .on('postgres_changes',{event:'*',schema:'public',table:'quiz_answers',filter:`room_code=eq.${roomCode}`},() => { if (alive) client.from('answers').select('*').eq('room_code',roomCode).then(({data}) => alive && setAnswers(data || [])) })
      .subscribe()
    return () => { alive = false; client.removeChannel(channel) }
  }, [client, roomCode])

  useEffect(() => {
    if (!room?.ends_at || room.status !== 'playing') return
    const tick = () => setRemaining(Math.max(0, Math.ceil((new Date(room.ends_at).getTime() - Date.now()) / 1000)))
    tick()
    const timer = setInterval(tick, 250)
    return () => clearInterval(timer)
  }, [room?.ends_at, room?.status])

  useEffect(() => {
    if (!isHost || room?.status !== 'playing' || room?.revealed) return
    const allAnswered = players.length > 0 && currentAnswers.length >= players.length
    if (remaining <= 0 || allAnswered) {
      client.from('rooms').update({revealed:true}).eq('code',roomCode).eq('question_index',room.question_index).eq('revealed',false).then(({error:e}) => e && setError(e.message))
    }
  }, [remaining, currentAnswers.length, players.length, room?.status, room?.revealed])

  useEffect(() => {
    if (!isHost || room?.status !== 'playing' || !room?.revealed) return
    const timer = setTimeout(() => advanceQuestion(), 4000)
    return () => clearTimeout(timer)
  }, [isHost, room?.status, room?.revealed, room?.question_index])

  useEffect(() => {
    if (room?.question_index !== undefined) setSelected(null)
  }, [room?.question_index])

  useEffect(() => {
    if (!client || !room?.revealed || !roomCode) return
    client.rpc('get_answer_reveal',{p_room_code:roomCode}).then(({data,error:e}) => {
      if (e) setError(e.message)
      else setReveal(data)
    })
  }, [client, room?.revealed, roomCode, room?.question_index])

  const saveConfig = () => {
    const next = {url:url.trim().replace(/\/$/,''),key:key.trim()}
    if (!next.url || !next.key) return setError('Indtast både Supabase Project URL og anon/public key.')
    try { new URL(next.url); makeClient(next.url,next.key) } catch { return setError('Supabase URL ser ikke gyldig ud.') }
    localStorage.setItem('quiz-supabase',JSON.stringify(next)); setConfig(next); setShowSettings(false); setError(''); setNotice('Supabase-forbindelsen er gemt på denne enhed.')
  }

  const createRoom = async () => {
    if (!client) return setShowSettings(true)
    setBusy(true); setError('')
    try {
      const code = makeCode()
      const {error:e} = await client.from('rooms').insert({code,status:'lobby',question_index:0})
      if (e) throw e
      await loadRoomData(code); setRoomCode(code); setPage('host')
    } catch(e) { setError(e.message || 'Kunne ikke oprette spilrum.') }
    finally { setBusy(false) }
  }

  const joinRoom = async () => {
    if (!client) return setShowSettings(true)
    if (!name.trim()) return setError('Skriv dit navn først.')
    const code = cleanCode(joinCode)
    if (code.length !== 6) return setError('Spilkoden skal være på 6 tegn.')
    setBusy(true); setError('')
    try {
      const {data:roomData,error:roomError} = await client.from('rooms').select('*').eq('code',code).single()
      if (roomError) throw new Error('Spilrummet findes ikke. Tjek koden.')
      if (roomData.status === 'finished') throw new Error('Dette spil er allerede afsluttet.')
      const {data,error:e} = await client.from('players').insert({room_code:code,name:name.trim().slice(0,24)}).select().single()
      if (e) throw e
      setPlayer(data); await loadRoomData(code); setRoomCode(code); setPage('player')
    } catch(e) { setError(e.message || 'Kunne ikke deltage i spillet.') }
    finally { setBusy(false) }
  }

  const startGame = async () => {
    if (players.length === 0) return setError('Vent på, at mindst én spiller deltager.')
    setBusy(true); setError('')
    const {error:e} = await client.from('rooms').update({status:'playing',question_index:0,ends_at:new Date(Date.now()+20000).toISOString(),revealed:false}).eq('code',roomCode)
    if (e) setError(e.message); setBusy(false)
  }

  const advanceQuestion = async () => {
    if (!client || !room || room.status !== 'playing') return
    const next = room.question_index + 1
    const update = next >= questions.length
      ? {status:'finished',ends_at:null,revealed:false}
      : {question_index:next,ends_at:new Date(Date.now()+20000).toISOString(),revealed:false}
    const {error:e} = await client.from('rooms').update(update).eq('code',roomCode).eq('status','playing').eq('question_index',room.question_index)
    if (e) setError(e.message)
  }

  const submitAnswer = async choice => {
    if (!client || !player || selected !== null || room?.status !== 'playing') return
    setSelected(choice)
    const {data,error:e} = await client.rpc('submit_answer',{p_room_code:roomCode,p_player_id:player.id,p_question_index:room.question_index,p_choice_index:choice})
    if (e) { setError(e.message); setSelected(null) }
    else if (data?.already_answered) setNotice('Dit svar er allerede registreret.')
  }

  const copyCode = async () => {
    try { await navigator.clipboard.writeText(roomCode); setNotice('Spilkoden er kopieret!') }
    catch { setNotice(`Spilkode: ${roomCode}`) }
  }

  const sortedPlayers = [...players].sort((a,b) => b.score-a.score || a.name.localeCompare(b.name))
  const myAnswer = answers.find(a => a.player_id === player?.id && a.question_index === room?.question_index)

  if (!client && !showSettings) return (
    <main className="shell"><div className="hero"><div className="brand"><span className="brand-icon">🧠</span> IDEOLOGI BRAINROT</div><div className="eyebrow">MULTIPLAYER QUIZ · 10 ROUNDS</div><h1>Hvem er<br/><span>ideologi-bossen?</span></h1><p className="lead">Liberalismen, socialismen og konservatismen — forklaret med memes, kaos og lidt faglighed.</p><button className="primary wide" onClick={()=>setShowSettings(true)}><Settings size={18}/> Forbind Supabase</button><p className="tiny">For at starte et spil skal Supabase være sat op.</p></div></main>
  )

  return (
    <main className="shell">
      <header className="topbar"><div className="brand"><span className="brand-icon">🧠</span> IDEOLOGI BRAINROT</div><button className="icon-btn" onClick={()=>setShowSettings(true)} title="Indstillinger"><Settings size={19}/></button></header>
      {error && <div className="alert error"><X size={17}/>{error}<button onClick={()=>setError('')}><X size={15}/></button></div>}
      {notice && <div className="alert success">{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}

      {showSettings && <div className="modal-backdrop"><section className="modal"><button className="modal-close" onClick={()=>setShowSettings(false)}><X/></button><div className="eyebrow">DATABASE OPSÆTNING</div><h2>Forbind Supabase</h2><p>Indsæt projektets URL og anon/public key fra Supabase → Project Settings → API.</p><label>Project URL</label><input value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://ditprojekt.supabase.co"/><label>Anon / Publishable key</label><input value={key} onChange={e=>setKey(e.target.value)} placeholder="eyJ... eller sb_publishable_..."/><button className="primary wide" onClick={saveConfig}>Gem forbindelse</button><p className="tiny">Nøglen gemmes kun lokalt i denne browser. Brug aldrig en service_role key her.</p></section></div>}

      {page === 'home' && <section className="home-grid"><div className="hero"><div className="eyebrow">10 SPØRGSMÅL · 1 VINDER</div><h1>Hvem er<br/><span>ideologi-bossen?</span></h1><p className="lead">Tre ideologier går ind i et klasseværelse. Kun én går ud med aura.</p><div className="ideology-row"><span>🗽 LIBERALISME</span><span>🚩 SOCIALISME</span><span>🏛️ KONSERVATISME</span></div></div><div className="action-card"><div className="action-option"><div className="option-icon purple"><Monitor/></div><div><h3>Opret spil</h3><p>Start et spil på storskærmen som vært.</p></div><button className="primary" onClick={createRoom} disabled={busy}>{busy?<LoaderCircle className="spin"/>:<Play size={17}/>} Opret</button></div><div className="divider"/><div className="action-option"><div className="option-icon green"><Smartphone/></div><div className="join-fields"><h3>Deltag i spil</h3><p>Indtast navn og den 6-cifrede kode.</p><input value={name} onChange={e=>setName(e.target.value)} placeholder="Dit navn" maxLength={24}/><input value={joinCode} onChange={e=>setJoinCode(cleanCode(e.target.value))} placeholder="SPILKODE" maxLength={6}/><button className="secondary wide" onClick={joinRoom} disabled={busy}>{busy?<LoaderCircle className="spin"/>:<Link2 size={17}/>} Deltag i spillet</button></div></div></div></section>}

      {page === 'host' && room && <section className="game-screen host-screen">
        <div className="game-top"><div><div className="eyebrow">VÆRT · SPILRUM</div><div className="room-code">{roomCode}<button className="icon-btn" onClick={copyCode}><Copy size={17}/></button></div></div><div className="player-count"><Users size={18}/>{players.length} spillere</div></div>
        {room.status === 'lobby' && <div className="lobby"><div className="lobby-icon">📱</div><div className="eyebrow">VENTER PÅ SPILLERE</div><h1>Scan ind i spillet</h1><p>Gå til spillets hjemmeside på mobilen og indtast koden herunder.</p><div className="big-code">{roomCode.split('').join(' ')}</div><div className="waiting-list">{players.length ? players.map(p=><span key={p.id}>{p.name}</span>) : <span className="muted">Ingen spillere endnu...</span>}</div><button className="primary start-btn" onClick={startGame} disabled={busy || players.length===0}><Play size={19}/> Start spillet</button></div>}
        {room.status === 'playing' && currentQuestion && <><div className="quiz-meta"><span>SPØRGSMÅL {room.question_index+1} / {questions.length}</span><span>{currentQuestion.category}</span></div><div className="timer-wrap"><div className="timer"><Clock3 size={22}/>{formatTime(remaining)}</div><div className="timer-track"><div className="timer-fill" style={{width:`${remaining/20*100}%`}}/></div></div><div className="question-card"><div className="question-emoji">{currentQuestion.emoji}</div><h1>{currentQuestion.prompt}</h1></div><div className="host-options">{currentQuestion.options.map((option,i)=><div className="host-answer" key={i}><b>{String.fromCharCode(65+i)}</b><span>{option}</span><small>{currentAnswers.filter(a=>a.choice_index===i).length} svar</small>{room.revealed && i===reveal?.correct_index && <Check className="answer-check" size={20}/>}</div>)}</div>{room.revealed && <div className="reveal-box"><b>Rigtigt svar:</b> {currentQuestion.options[reveal?.correct_index]}<p>{reveal?.explanation}</p></div>}<div className="host-bottom"><span>{currentAnswers.length} / {players.length} har svaret</span><div className="mini-avatars">{players.map(p=><span className={answeredIds.has(p.id)?'avatar done':'avatar'} key={p.id}>{p.name.slice(0,1).toUpperCase()}</span>)}</div></div></>}
        {isFinished && <Leaderboard players={sortedPlayers} questions={questions} onHome={()=>{setPage('home');setRoomCode('');setRoom(null)}}/>}
      </section>}

      {page === 'player' && room && player && <section className="player-screen">
        <div className="player-head"><div className="brand"><span className="brand-icon">🧠</span> BRAINROT QUIZ</div><span className="player-name">{player.name}</span></div>
        {room.status === 'lobby' && <div className="player-wait"><div className="lobby-icon">⏳</div><h1>Du er med!</h1><p>Venter på at værten starter spillet.</p><div className="waiting-code">SPILKODE <b>{roomCode}</b></div></div>}
        {room.status === 'playing' && currentQuestion && <><div className="player-progress"><span>SPØRGSMÅL {room.question_index+1} / {questions.length}</span><span><Clock3 size={15}/>{remaining}s</span></div><div className="player-timer"><div style={{width:`${remaining/20*100}%`}}/></div><div className="player-question"><div className="eyebrow">{currentQuestion.category}</div><h1>{currentQuestion.prompt}</h1></div><div className="player-options">{currentQuestion.options.map((option,i)=><button key={i} className={`answer-button ${selected===i?'chosen':''} ${myAnswer && room.revealed && i===reveal?.correct_index?'correct':''}`} onClick={()=>submitAnswer(i)} disabled={selected!==null || remaining===0}><b>{String.fromCharCode(65+i)}</b><span>{option}</span>{selected===i && <Check size={19}/>}</button>)}</div>{selected!==null && <div className="answer-feedback"><Check size={18}/> {room.revealed ? (myAnswer?.choice_index === reveal?.correct_index ? 'Korrekt! +100 point' : 'Ikke helt — bedre held næste gang!') : 'Dit svar er låst — vent på de andre!'}</div>}{room.revealed && <div className="reveal-box"><b>Rigtigt svar:</b> {currentQuestion.options[reveal?.correct_index]}<p>{reveal?.explanation}</p></div>}</>}
        {room.status === 'finished' && <div className="player-finished"><Trophy size={42}/><h1>Spillet er slut!</h1><p>Se den endelige rangliste på storskærmen.</p><div className="your-score">Din score <b>{player.score} point</b></div></div>}
      </section>}
    </main>
  )
}

function Leaderboard({players,questions,onHome}) {
  return <div className="leaderboard"><div className="trophy">🏆</div><div className="eyebrow">GAME OVER</div><h1>Den endelige rangliste</h1><p>Hvem havde mest ideologi-aura?</p><div className="ranking">{players.map((p,i)=><div className={`rank-row rank-${i+1}`} key={p.id}><div className="rank-number">{i===0?<Crown size={20}/>:i+1}</div><div className="rank-avatar">{p.name.slice(0,1).toUpperCase()}</div><b>{p.name}</b><strong>{p.score} <small>point</small></strong></div>)}</div>{players[0] && <div className="winner">👑 {players[0].name} er ideologi-bossen!</div>}<button className="secondary wide" onClick={onHome}>Til forsiden</button></div>
}

createRoot(document.getElementById('root')).render(<App/>)
