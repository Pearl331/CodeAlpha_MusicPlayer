import { useState, useEffect, useRef } from 'react';
import './App.css';

const INITIAL_ARTIST = "Atif Aslam"; 

function App() {
  const [tracks, setTracks] = useState([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);
  const [searchQuery, setSearchQuery] = useState(INITIAL_ARTIST); 
  const [loading, setLoading] = useState(false);

  const audioRef = useRef(null);
  const progressBarRef = useRef(null);

  // Core Live API Fetch Engine
  const fetchSongs = async (query) => {
    if (!query) return;
    setLoading(true);
    try {
      const response = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&limit=15`);
      const data = await response.json();
      
      if (data.results && data.results.length > 0) {
        const formattedTracks = data.results.map((track) => ({
          id: track.trackId,
          title: track.trackName,
          artist: track.artistName,
          audioUrl: track.previewUrl, 
          coverUrl: track.artworkUrl100.replace("100x100bb.jpg", "500x500bb.jpg") 
        }));
        setTracks(formattedTracks);
        setCurrentTrackIndex(0); 
        setIsPlaying(false);
      }
    } catch (error) {
      console.error("Error fetching live audio data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Fixed Initial Load Effect (Zero ESLint Warnings)
  useEffect(() => {
    let isMounted = true;
    
    const loadInitialData = async () => {
      if (isMounted) {
        await fetchSongs(INITIAL_ARTIST);
      }
    };

    loadInitialData();

    return () => {
      isMounted = false;
    };
  }, []); 

  const currentTrack = tracks[currentTrackIndex];

  // Track Change Controller
  useEffect(() => {
    if (audioRef.current && currentTrack) {
      audioRef.current.load();
      if (isPlaying) {
        audioRef.current.play().catch(err => console.log("Playback interaction error:", err));
      }
    }
  }, [currentTrackIndex, currentTrack, isPlaying]);

  // Global Volume Sync
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlay = () => {
    if (!currentTrack) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(err => console.log("Playback path error:", err));
    }
    setIsPlaying(!isPlaying);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchSongs(searchQuery);
  };

  const handleTimeUpdate = () => {
    setCurrentTime(audioRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    setDuration(audioRef.current.duration);
  };

  const handleTrackEnded = () => {
    nextTrack();
  };

  const nextTrack = () => {
    if (tracks.length === 0) return;
    setCurrentTrackIndex((prevIndex) => (prevIndex + 1) % tracks.length);
  };

  const prevTrack = () => {
    if (tracks.length === 0) return;
    setCurrentTrackIndex((prevIndex) => (prevIndex - 1 + tracks.length) % tracks.length);
  };

  const handleProgressClick = (e) => {
    if (!duration) return;
    const width = progressBarRef.current.clientWidth;
    const clickX = e.nativeEvent.offsetX;
    const newTime = (clickX / width) * duration;
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const formatTime = (seconds) => {
    if (isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const progressPercent = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div className="master-app-wrapper">
      <div className="player-grid-container">
        
        {/* LEFT DECK: CORE PLAYER SYSTEM */}
        <div className="player-deck">
          
          {/* SEARCH SYSTEM */}
          <form className="search-box-form" onSubmit={handleSearchSubmit}>
            <input 
              type="text" 
              placeholder="Search Artist, Song, Pop..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input-field"
            />
            <button type="submit" className="search-action-btn">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            </button>
          </form>

          {loading ? (
            <div className="system-status-loader">LOADING AUDIO STREAM...</div>
          ) : currentTrack ? (
            <>
              {/* Vinyl Image Rotator */}
              <div className="artwork-stage">
                <div className={`vinyl-record ${isPlaying ? 'spinning' : ''}`}>
                  <img src={currentTrack.coverUrl} alt={currentTrack.title} />
                  <div className="vinyl-center-axis"></div>
                </div>
              </div>

              {/* Track Labels */}
              <div className="track-meta">
                <h2>{currentTrack.title}</h2>
                <p>{currentTrack.artist}</p>
              </div>

              {/* Audio Engine */}
              <audio 
                ref={audioRef}
                src={currentTrack.audioUrl}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onEnded={handleTrackEnded}
              />

              {/* Timeline System */}
              <div className="timeline-container">
                <span className="timestamp">{formatTime(currentTime)}</span>
                <div className="progress-track-wrapper" ref={progressBarRef} onClick={handleProgressClick}>
                  <div className="progress-filled-line" style={{ width: `${progressPercent}%` }}></div>
                </div>
                <span className="timestamp">{formatTime(duration)}</span>
              </div>

              {/* Playback Controls */}
              <div className="playback-control-row">
                <button className="control-icon-btn" onClick={prevTrack} title="Previous">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="19 20 9 12 19 4 19 20"></polygon><line x1="5" y1="19" x2="5" y2="5" stroke="currentColor" strokeWidth="2"></line></svg>
                </button>

                <button className="master-action-play" onClick={togglePlay} title={isPlaying ? "Pause" : "Play"}>
                  {isPlaying ? (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"></path></svg>
                  ) : (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                  )}
                </button>

                <button className="control-icon-btn" onClick={nextTrack} title="Next">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 4 15 12 5 20 5 4"></polygon><line x1="19" y1="5" x2="19" y2="19" stroke="currentColor" strokeWidth="2"></line></svg>
                </button>
              </div>

              {/* Volume System */}
              <div className="volume-control-system">
                <button className="volume-toggle" onClick={() => setIsMuted(!isMuted)}>
                  {isMuted || volume === 0 ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 5L6 9H2v6h4l5 4V5z"></path><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 5L6 9H2v6h4l5 4V5z"></path><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
                  )}
                </button>
                <input 
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.01"
                  value={isMuted ? 0 : volume} 
                  onChange={(e) => {
                    setVolume(parseFloat(e.target.value));
                    setIsMuted(false);
                  }}
                  className="volume-slider-input"
                />
              </div>
            </>
          ) : (
            <div className="system-status-loader">No tracks found. Try another search!</div>
          )}
        </div>

        {/* RIGHT DECK: DYNAMIC API PLAYLIST */}
        <div className="playlist-deck">
          <span className="playlist-heading">LIVE SEARCH RESULTS</span>
          <div className="playlist-scroll-node">
            {tracks.map((track, idx) => (
              <div 
                key={track.id} 
                className={`playlist-row-item ${idx === currentTrackIndex ? 'active-track-node' : ''}`}
                onClick={() => {
                  setCurrentTrackIndex(idx);
                  setIsPlaying(true);
                }}
              >
                <img src={track.coverUrl} alt={track.title} className="row-thumbnail" />
                <div className="row-metadata">
                  <h4>{track.title}</h4>
                  <p>{track.artist}</p>
                </div>
                {idx === currentTrackIndex && isPlaying && (
                  <div className="audio-wave-equalizer">
                    <div className="eq-bar bar-1"></div>
                    <div className="eq-bar bar-2"></div>
                    <div className="eq-bar bar-3"></div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

export default App;