import styles from '../css/PlayerPage.module.css';
import '../css/PlayerPage.css'
import React, { useState, useEffect, useRef } from 'react';
import Cookies from 'js-cookie';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
// ─── Types ───────────────────────────────────────────────────────────────────

type MatchResult = 'win' | 'loss' ;

interface Match {
  file_name: string
  date: string;
  map: string;
  opponent: string;
  result: MatchResult;
  score: string;
  kills: number;
  assists: number;
  deaths: number;
}

interface SeasonStats {
  appearances: string;
  kills: string;
  assists: string;
  deaths: string;
  KD: number;
}

interface GameNote {
  matchLabel: string;
  text: string;
}

interface UnparsedNote {
  text: string;
}

// This is what the API returns — matches your Go response shape
interface PlayerPageData {
  hasMatches: boolean;
  hasTeams: boolean;
  steamLinked: boolean;
  teams: Team[];
  steamId?: number;
  // these get added later once you build out the stats endpoint
  stats?: SeasonStats;
  recentMatches?: Match[];
  gameNotes?: GameNote[];
  unparsedNotes?: UnparsedNote[];

}
interface Team {
  team_name: string;
  team_picture: string | null;
  desc: string;
  id: number;
}

// ─── Sub-components ──────────────────────────────────────────────────────────

const resultLabels: Record<MatchResult, string> = {
  win: 'W',
  loss: 'L',
};

function MatchRow({ match }: { match: Match }) {
  const navigate = useNavigate();
  return (
    <div className={styles.matchRow} onClick={()=> {
      navigate(`/advancedStats?file=${match.file_name}&map=${match.map}`)
    }}>
      <span className={`${styles.matchResult} ${styles[match.result]}`}>
        {resultLabels[match.result]} {match.score}
      </span>
      <span className={styles.matchOpponent}>{match.opponent}</span>
      <span className={styles.matchStat}>
        <span className={styles.hi}>{match.map}</span>
      </span>
      <span className={styles.matchStat}>
        <span className={styles.hi}>{match.kills}</span> kills
      </span>
      <span className={styles.matchStat}>
        <span className={styles.hi}>{match.assists}</span> assists
      </span>
      <span className={styles.matchStat}>
        <span className={styles.hi}>{match.deaths}</span> deaths
      </span>
      
    </div>
  );
}

function NoteCard({ note }: { note: GameNote }) {
  return (
    <div className={styles.noteCard}>
      <div className={styles.noteMatch}>{note.matchLabel}</div>
      <div className={styles.noteText}>{note.text}</div>
    </div>
  );
}

function UnparsedCard({ note }: { note: UnparsedNote }) {
  return (
    <div className={styles.unparsedCard}>
      <div className={styles.rawLabel}>Raw · unprocessed</div>
      <div className={styles.rawText}>{note.text}</div>
      <button className={styles.parseBtn}>Parse note →</button>
    </div>
  );
}

// ─── Loading state ────────────────────────────────────────────────────────────

function LoadingState() {
  return (
    <>
      
      <main className={styles.page}>
        <div className={styles.playerHeader}>
          {/* Avatar placeholder */}
          <div className={styles.playerAvatar} style={{ background: '#252836' }} />
          <div className={styles.playerMeta}>
            <div style={{ width: 160, height: 20, background: '#252836', borderRadius: 4, marginBottom: 8 }} />
            <div style={{ width: 220, height: 14, background: '#1c1f2b', borderRadius: 4 }} />
          </div>
        </div>
        <div className={styles.statsPanel} style={{ opacity: 0.4 }}>
          <div className={styles.statsPanelHeader}>
            <span className={styles.label}>Season stats</span>
          </div>
          <div className={styles.statGrid}>
            {['Appearances', 'Goals', 'Assists', 'Avg rating', 'Mins played'].map(label => (
              <div key={label} className={styles.statCell}>
                <div className={styles.statValue}>—</div>
                <div className={styles.statLabel}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}

// ─── No matches state ─────────────────────────────────────────────────────────
const PROFILE_TABS = ["default", "stats", "teams"] as const;
type ProfileTabs = (typeof PROFILE_TABS)[number]


// ─── Onboarding modal ─────────────────────────────────────────────────────────

type ModalView = 'choice' | 'manual' | 'success';

function OnboardingModal({ onClose }: { onClose: () => void }) {
  const [view, setView] = useState<ModalView>('choice');
  const [steamId, setSteamId] = useState('');
  const [hint, setHint] = useState({ text: '', valid: false });
  const [loading, setLoading] = useState(false);

  function handleInput(val: string) {
    const digits = val.replace(/\D/g, '');
    setSteamId(digits);
    const remaining = 17 - digits.length;
    if (digits.length === 0) {
      setHint({ text: '', valid: false });
    } else if (digits.length < 17) {
      setHint({ text: `${remaining} digit${remaining === 1 ? '' : 's'} remaining`, valid: false });
    } else {
      setHint({ text: '✓ looks valid', valid: true });
    }
  }

  function handleLink() {
    setLoading(true);
    fetch('http://localhost:4000/api/player/link-steam', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ steamId }),
    })
      .then(res => {
        if (res.status === 409) {
          setHint({ text: '✕ already linked to another account', valid: false });
          return;
        }
        if (!res.ok) {
          setHint({ text: '✕ something went wrong, try again', valid: false });
          return;
        }
        Cookies.set('steamLinked', 'true', { expires: 365 });
        setView('success');
      })
      .catch(() => setHint({ text: '✕ network error, try again', valid: false }))
      .finally(() => setLoading(false));
  }

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modal}>

        {view === 'choice' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span className={styles.label}>Account setup</span>
              <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#5c6080', cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>
            <h2>Link your Steam account</h2>
            <p>Connect Steam to unlock full match stats, history syncing, and more.</p>
            <div className={styles.modalDivider} />
            <button className={styles.steamPrimaryBtn} onClick={() => window.location.href = 'http://localhost:4000/auth/steam'}>
              Sign in via Steam
            </button>
            <button className={styles.steamSecondaryBtn} onClick={() => setView('manual')}>
              Enter Steam ID manually
            </button>
            <button className={styles.skipBtn} onClick={onClose}>
              Skip for now — I'll link later
            </button>
          </>
        )}

        {view === 'manual' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <button
                onClick={() => setView('choice')}
                className={styles.steamSecondaryBtn}
                style={{ width: 28, height: 28, padding: 0, justifyContent: 'center', marginBottom: 0, flexShrink: 0 }}
              >←</button>
              <div>
                <span className={styles.label} style={{ display: 'block' }}>Manual entry</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>Enter your Steam ID</span>
              </div>
            </div>
            <p>Your Steam ID is a 17-digit number. Find it at <code>steamid.io</code> or in your Steam profile URL.</p>
            <input
              className={styles.steamInput}
              type="text"
              placeholder="76561198XXXXXXXXX"
              maxLength={17}
              value={steamId}
              onChange={e => handleInput(e.target.value)}
            />
            <div className={`${styles.inputHint} ${hint.valid ? styles.valid : ''}`}>{hint.text}</div>
            <button
              className={styles.steamPrimaryBtn}
              onClick={handleLink}
              disabled={!hint.valid || loading}
              style={!hint.valid || loading ? { background: '#2a3550', color: '#5c6080', cursor: 'not-allowed' } : {}}
            >
              {loading ? 'Linking...' : 'Link account'}
            </button>
          </>
        )}

        {view === 'success' && (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#0e2a1a', border: '1px solid #1a4430', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', fontSize: 22, color: '#3dca7a' }}>✓</div>
            <h2>Steam account linked</h2>
            <p>Your Steam ID has been saved to your profile.</p>
            <button className={styles.steamSecondaryBtn} style={{ justifyContent: 'center' }} onClick={onClose}>
              Continue to dashboard
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

function CreateTeamModal({onClose} : {onClose: () => void}){
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [teamName, setTeamName] = useState("");
  const [teamDesc, setTeamDesc] = useState("");
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0] ?? null;
      setFile(f);
    // setStatus(null);
  };

  async function handleTeamCreation(e: React.FormEvent){
    
    e.preventDefault();
    const fd = new FormData();
    fd.append("team_name", teamName)
    if (file){
      fd.append('team_picture', file);
    }
    fd.append("desc", teamDesc)
    try {
      const res = await fetch(`http://localhost:4000/api/team/createTeam`, {
        method: 'POST',
        credentials: 'include',
        body: fd,
      });
      if (res.ok) {
        setStatus({ type: 'success', msg: 'Team Created successfully.' });
      } else {
        setStatus({ type: 'error', msg: 'Team was not created.' });
      }
    } catch{
      setStatus({ type: 'error', msg: 'Unexpected Error while creating team.' });
    }
  }
  return (<div className={styles.modalOverlay}>
    <div  className={styles.createTeam}>
      
      <button onClick={onClose} style={{ float:'right', background: 'none', border: 'none', color: '#5c6080', cursor: 'pointer', fontSize: 22, padding:"1.5rem" }}>✕</button>
      <br></br>
      <div>
        Create your team!
        <div className={styles.teamForm}>
            <input 
            value={teamName}
            placeholder="Team Name" 
            name="team_name" 
            onChange={e => setTeamName(e.target.value)}
            required></input>
            
            {/* <label>Upload Profile Picture</label> */}
            <button
              className="upload-browse-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              Browse Pictures
            </button>
            <input  
              name="team_picture" 
              ref={fileInputRef}
              accept='image/*'
              type="file"
              style={{display:'none'}}
              onChange={handleFileChange}
            />
            <input 
              placeholder='A Team Description' 
              name="desc"
              value={teamDesc}
              onChange={e => setTeamDesc(e.target.value)}
            />
            <br></br>
            <button type='submit' onClick={handleTeamCreation}>Submit</button>
        </div>
        {status && (
          <p className={`upload-status ${status.type}`}>{status.msg}</p>
        )}

      </div>
    </div>
  </div>)
}
// ─── Main component ───────────────────────────────────────────────────────────

export default function PlayerPage() {
  const [data, setData] = useState<PlayerPageData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [currentView, setCurrentView] = useState<ProfileTabs>('default')
  
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    fetch('http://localhost:4000/api/player/me/stats', { credentials: 'include' })
      .then(res => {
        if (res.status === 401) {
          // Not logged in — kick them back to login
          console.log("Not logged in, redirecting")
          window.location.href = '/';
          return null;
        }
        if (!res.ok) throw new Error('Failed to load player data');
        return res.json();
      })
      .then((d: PlayerPageData | null) => {
        if (!d) return;
        setData(d);
        // Server data is the source of truth for whether Steam is linked —
        // prompt to link it instead of silently showing an empty profile.
        if (!d.steamLinked) {
          setShowModal(true);
        }
      })
      .catch(err => {
        console.error(err);
        setError('Something went wrong loading your profile.');
      })
  }, []); // empty array — runs once on mount, which is exactly what we want

  if (loading) return <LoadingState />;

  if (error) return (
    <main className={styles.page} style={{ paddingTop: 80, textAlign: 'center' }}>
      <div style={{ color: '#ca4343', fontSize: 13 }}>{error}</div>
    </main>
  );

  if (!data) return null;
  console.log(data)
  // State 2 — Steam linked but no demos parsed yet
  // if (!data.hasMatches) {
  //   return <>
  //     {showModal && <OnboardingModal onClose={() => setShowModal(false)} />}    

  //     {loading ? (
  //       <NoMatchesState username="" />
  //     ) :  user ? (
  //       <NoMatchesState username={user.playerName ? user.playerName : user.username} />
  //     ) : (<NoMatchesState username="An Error Occurred" />

  //     ) }
  //   </>
  // }
     

  // State 3 — full data, render the page
  console.log(data.teams)
  console.log(data.hasTeams)
  const initials = (user?.playerName ?? user?.username ?? '').slice(0, 2).toUpperCase();

  return (
    <>
      {showModal && <OnboardingModal onClose={() => setShowModal(false)} />}
      {showTeamModal && <CreateTeamModal onClose={() => setShowTeamModal(false)}/>}
      
      {/*  */}

      <main className={styles.page}>

        {/* Player Header */}
        <div className={styles.playerHeader}>
          <div className={styles.playerAvatar}>{
          user?.profilePic  == ""  ? initials : <><img className={styles.img} src={user?.profilePicfull}></img></>
          }</div>
          <div className={styles.playerMeta}>
            <h1>{user?.playerName ?? user?.username}</h1>
            <div className={styles.sub}>
              {user?.teamName ?? 'No team'}
            </div>
          </div>
        </div>
        {/* DEMO AND TEAM BUTTONS */}
        <div style={{display:"flex", justifyContent:"space-between"}}>
          <div>
             <button>Upload Demo</button>
          </div>
          <div>
            <button onClick={() => setShowTeamModal(true)}>

              Create Team
            </button>
          </div>
        </div>
        <div className={"tabContainer"}>
            <div className={"viewTabs"}>
              {(PROFILE_TABS.map(v => {
                return (<button
                  key={v}
                  className={`viewTabButton ${currentView === v ? 'active' : ''}`}
                  onClick={() => setCurrentView(v)}
                >
                  {v}
                </button>)
              }))}
                
            </div>
                
            
        </div>

        { currentView == 'default' && (
            <>
              <div className={styles.statsPanel}>
                <div className={styles.statsPanelHeader}>
                  <span className={styles.label}>Overall stats</span>
                </div>
                <div className={styles.statGrid}>
                  {(['appearances', 'kills', 'assists', 'deaths', 'KD'] as const).map(key => (
                    <div key={key} className={styles.statCell}>
                      <div className={`${styles.statValue}`}>
                        {typeof data.stats?.[key] === 'number' ? Math.floor(data.stats[key] * 100) / 100 : data.stats?.[key] ?? '—'}
                      </div>
                      <div className={styles.statLabel}>
                        {{ appearances: 'Appearances', kills:'kills', assists: 'Assists', deaths:'deaths', KD:"Ratio" }[key]}
                      </div>
                    </div>
                  ))}
                </div>
                {(data.hasMatches ? (<>
                  <div className={styles.recentLabel}>Recent matches</div>
                    <div className={styles.matchList}>
                      
                      {(data.recentMatches ?? []).map((match, i) => (
                        <MatchRow key={i} match={match} />
                      ))}
                  </div>
                </>) : (<>
                  <div style={{ padding: '32px 0', textAlign: 'center' }}>
                  <div style={{ fontSize: 13, color: '#5c6080', marginBottom: 8 }}>No data yet</div>
                  <div style={{ fontSize: 12, color: '#3a3f58' }}>
                    This will show case the most recent matches that you've played in.
                  </div>
                </div>
                </>))}
                
                </div>

                <div style={{position: "relative"}} className={styles.statsPanel} >
                    {(data.hasTeams ? (<div className='teamSummary'>
                      {data.teams.map((v,i) => {
                        const initials = (v.team_name ??  '').slice(0, 2).toUpperCase();
                        return <Link key={i} style={{textDecoration:"none", color:"inherit"}} to={`/Team?teamid=${v.id}`}><div className="teamRow" >
                          
                          <div className="teamAvatar">
                            {
                              (v.team_picture == "" ? (<img></img>): (<div>{initials}</div>))
                            }    
                          </div>
                            <div className='teamInfo'>
                              <span className="teamName">
                                {v.team_name}
                              </span>
                              <span className="teamDesc">
                                {v.desc}
                              </span>
                              
                            </div>
                            <hr style={{margin:"0 auto", flexBasis:"100%", maxWidth:"85%",width:"100%", color:"rgba(58, 63, 88, 0.58)"}}></hr>                            
                        </div>
                        </Link>

                      })}
                      
                    </div>) : (<>Bro</>))}
                </div>
            </>
        )}
        
        { currentView == 'stats' && (
            <>
              <div className={styles.statsPanel}>
                <div style={{ padding: '32px 0', textAlign: 'center' }}>
                  <div style={{ fontSize: 13, color: '#5c6080', marginBottom: 8 }}>No data yet</div>
                  <div style={{ fontSize: 12, color: '#3a3f58' }}>
                    This will be your main stats across all teams
                  </div>
                </div>
              </div>
              
            </>
        )}

        { currentView == 'teams' && (
            <>
              <div style={{position: "relative"}} className={styles.statsPanel} >
                    {(data.hasTeams ? (<div className='teamSummary'>
                      {data.teams.map((v,i) => {
                        const initials = (v.team_name ??  '').slice(0, 2).toUpperCase();
                        return <Link key={i} style={{textDecoration:"none", color:"inherit"}} to={`/Team?teamid=${v.id}`}><div className="teamRow" >
                          
                          <div className="teamAvatar">
                            {
                              (v.team_picture == "" ? (<img></img>): (<div>{initials}</div>))
                            }    
                          </div>
                            <div className='teamInfo'>
                              <span className="teamName">
                                {v.team_name}
                              </span>
                              <span className="teamDesc">
                                {v.desc}
                              </span>
                              
                            </div>
                            <div style={{right:"10%", position:"absolute"}}>Leave Team</div>
                            <div style={{right:"20%", position:"absolute"}}>Star</div>
                            <hr style={{margin:"0 auto", flexBasis:"100%", maxWidth:"85%",width:"100%", color:"rgba(58, 63, 88, 0.58)"}}></hr>                            
                        </div>
                        </Link>

                      })}
                      
                    </div>) : (<>Bro</>))}
                </div>
              
            </>
        )}

        {/* Stats Panel */}
        

        {/* Team Notes */}
        {/* <div className={styles.teamSection}>
          <div className={styles.teamSectionHeader} onClick={() => {
            navigate('/Team')
          }}>
            <div className={styles.teamName}>
              <div className={styles.teamBadge}>
                {user?.teamName?.slice(0, 2).toUpperCase() ?? '??'}
              </div>
              {user?.teamName ?? 'No team'}
            </div>
          </div>

          <div className={styles.notesGrid}>
            <div className={styles.notesCol}>
              <div className={styles.notesColHeader}>
                <span className={styles.colLabel}>Games with notes</span>
                <span className={styles.countBadge}>{data.gameNotes?.length ?? 0}</span>
              </div>
              {(data.gameNotes ?? []).map((note, i) => (
                <NoteCard key={i} note={note} />
              ))}
            </div>

            <div className={styles.notesCol}>
              <div className={styles.notesColHeader}>
                <span className={styles.colLabel}>Unparsed notes</span>
                <span className={styles.countBadge}>{data.unparsedNotes?.length ?? 0}</span>
              </div>
              {(data.unparsedNotes ?? []).map((note, i) => (
                <UnparsedCard key={i} note={note} />
              ))}
            </div>
          </div>
        </div> */}

      </main>
    </>
  );
}