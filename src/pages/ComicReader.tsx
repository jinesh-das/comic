import { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { ZoomIn, ZoomOut, Home, Maximize, ChevronLeft, ChevronRight } from 'lucide-react';

const PAGE_FLIP_SOUND = 'https://actions.google.com/sounds/v1/foley/book_page_turn.ogg';

const pages = [
  '/assets/cover.png',
  '/assets/intro.png',
  '/assets/page1.png',
  '/assets/page2.png',
  '/assets/page3.png',
  '/assets/page4.png',
  '/assets/page5.png',
  '/assets/page6.png',
  '/assets/page7.png',
];

type FlipDir = 'next' | 'prev';
type Mode = 'idle' | 'auto' | 'drag' | 'completing' | 'snapping';

export default function ComicReader() {
  const [currentPage, setCurrentPage] = useState(0);
  const [pendingPage, setPendingPage] = useState(0);
  const [flipDir, setFlipDir] = useState<FlipDir>('next');
  const [mode, setMode] = useState<Mode>('idle');
  const [leafAngle, setLeafAngle] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);

  const flipAudio = useRef<HTMLAudioElement>(null);
  const pageImgRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const dragStartX = useRef(0);
  const dragWidth = useRef(500);
  const touchStartX = useRef(0);

  const isInteracting = mode !== 'idle';
  const isFirst = currentPage === 0;
  const isLast = currentPage === pages.length - 1;
  const progress = (currentPage / (pages.length - 1)) * 100;

  const playFlip = () => {
    if (!flipAudio.current) return;
    flipAudio.current.currentTime = 0;
    flipAudio.current.volume = 0.85;
    flipAudio.current.play().catch(() => { });
  };

  // ── Auto flip (buttons / swipe / keyboard) ──────────────
  const autoFlip = useCallback((dir: FlipDir) => {
    if (isInteracting || isZoomed) return;
    const target = dir === 'next' ? currentPage + 1 : currentPage - 1;
    if (target < 0 || target >= pages.length) return;
    playFlip();
    setPendingPage(target);
    setFlipDir(dir);
    setLeafAngle(0);
    setMode('auto');
    setTimeout(() => { setCurrentPage(target); setMode('idle'); }, 650);
  }, [isInteracting, isZoomed, currentPage]);

  // ── Drag start ──────────────────────────────────────────
  const startDrag = useCallback((e: PointerEvent, dir: FlipDir) => {
    if (isInteracting || isZoomed) return;
    const target = dir === 'next' ? currentPage + 1 : currentPage - 1;
    if (target < 0 || target >= pages.length) return;

    dragging.current = true;
    dragStartX.current = e.clientX;
    dragWidth.current = pageImgRef.current?.offsetWidth ?? 500;
    setPendingPage(target);
    setFlipDir(dir);
    setLeafAngle(0);
    setMode('drag');
  }, [isInteracting, isZoomed, currentPage]);

  // ── Global pointer tracking ─────────────────────────────
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current) return;
      const dx = dragStartX.current - e.clientX;
      // next = drag left (dx>0) → angle toward -180
      // prev = drag right (dx<0) → angle toward +180
      setFlipDir(prev => {
        const raw = prev === 'next'
          ? Math.max(0, dx / dragWidth.current) * -180
          : Math.max(0, -dx / dragWidth.current) * 180;
        setLeafAngle(Math.max(-180, Math.min(180, raw)));
        return prev;
      });
    };

    const onUp = () => {
      if (!dragging.current) return;
      dragging.current = false;
      setLeafAngle(prev => {
        const abs = Math.abs(prev);
        setFlipDir(dir => {
          setPendingPage(pg => {
            if (abs >= 85) {
              // Complete the flip
              playFlip();
              const target = pg;
              setMode('completing');
              const finalAngle = dir === 'next' ? -180 : 180;
              setLeafAngle(finalAngle);
              setTimeout(() => { setCurrentPage(target); setMode('idle'); setLeafAngle(0); }, 280);
            } else {
              // Snap back
              setMode('snapping');
              setLeafAngle(0);
              setTimeout(() => setMode('idle'), 350);
            }
            return pg;
          });
          return dir;
        });
        return prev;
      });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  // ── Keyboard ────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') autoFlip('next');
      if (e.key === 'ArrowLeft') autoFlip('prev');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [autoFlip]);

  // Preload adjacent pages
  useEffect(() => {
    [currentPage - 1, currentPage + 1].forEach(i => {
      if (i >= 0 && i < pages.length) { const img = new Image(); img.src = pages[i]; }
    });
  }, [currentPage]);

  // ── Leaf style ──────────────────────────────────────────
  const leafOrigin = flipDir === 'next' ? 'left center' : 'right center';
  const leafStyle: React.CSSProperties =
    mode === 'drag'
      ? { transformOrigin: leafOrigin, transform: `rotateY(${leafAngle}deg)`, transition: 'none' }
      : mode === 'completing' || mode === 'snapping'
        ? { transformOrigin: leafOrigin, transform: `rotateY(${leafAngle}deg)`, transition: 'transform 0.28s ease-in' }
        : { transformOrigin: leafOrigin };

  const leafClass = mode === 'auto'
    ? `book-leaf ${flipDir === 'next' ? 'leaf-flip-forward' : 'leaf-flip-backward'}`
    : 'book-leaf';

  const leafFront = flipDir === 'next' ? currentPage : pendingPage;
  const leafBack = flipDir === 'next' ? pendingPage : currentPage;

  return (
    <TransformWrapper
      initialScale={1} minScale={1} maxScale={4} centerOnInit
      wheel={{ step: 0.1 }}
      panning={{ disabled: !isZoomed }}
      doubleClick={{ disabled: true }}
      onZoom={ref => setIsZoomed(ref.state.scale > 1.02)}
    >
      {({ zoomIn, zoomOut, resetTransform }) => (
        <div
          className="reader-root"
          onTouchStart={e => { touchStartX.current = e.touches[0].clientX; }}
          onTouchEnd={e => {
            if (isZoomed || isInteracting) return;
            const dx = e.changedTouches[0].clientX - touchStartX.current;
            if (Math.abs(dx) > 60) autoFlip(dx < 0 ? 'next' : 'prev');
          }}
        >
          <audio ref={flipAudio} src={PAGE_FLIP_SOUND} preload="auto" />

          {/* ── Topbar ── */}
          <header className="reader-topbar">
            <Link to="/" className="nav-pill">
              <Home size={15} strokeWidth={2} /><span>Home</span>
            </Link>
            <h1 className="reader-title">Issue #1</h1>
            <div className="zoom-pill">
              <button className="zoom-pill-btn" onClick={() => zoomOut()} title="Zoom Out">
                <ZoomOut size={14} strokeWidth={2.2} /><span className="zoom-label">Out</span>
              </button>
              <button className="zoom-pill-btn zoom-pill-divider"
                onClick={() => { resetTransform(); setIsZoomed(false); }} title="Reset">
                <Maximize size={14} strokeWidth={2.2} /><span className="zoom-label">Reset</span>
              </button>
              <button className="zoom-pill-btn" onClick={() => zoomIn()} title="Zoom In">
                <ZoomIn size={14} strokeWidth={2.2} /><span className="zoom-label">In</span>
              </button>
            </div>
          </header>

          {/* ── Book Stage ── */}
          <div className="book-stage">
            <button className={`nav-arrow nav-arrow-left${isFirst || isZoomed ? ' nav-arrow-hidden' : ''}`}
              onClick={() => autoFlip('prev')} disabled={isFirst} aria-label="Previous page">
              <ChevronLeft size={26} strokeWidth={2} />
            </button>

            <TransformComponent
              wrapperStyle={{ flex: 1, height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
              contentStyle={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', height: '100%' }}
            >
              <div className="book-scene">
                <div className="book-ground-shadow" />

                {/* Bottom layer: destination */}
                {isInteracting && (
                  <div className="book-layer book-layer-bottom">
                    <img src={pages[pendingPage]} alt="" draggable={false} className="book-img" />
                  </div>
                )}

                {/* Static page with drag handles */}
                {!isInteracting && (
                  <div className="book-layer book-layer-static" ref={pageImgRef}>
                    <img src={pages[currentPage]} alt={`Page ${currentPage + 1}`} draggable={false} className="book-img" />
                    {/* Right drag zone → next page */}
                    {!isLast && !isZoomed && (
                      <div className="drag-zone drag-zone-right"
                        title="Drag to turn page"
                        onPointerDown={e => startDrag(e.nativeEvent, 'next')} />
                    )}
                    {/* Left drag zone → prev page */}
                    {!isFirst && !isZoomed && (
                      <div className="drag-zone drag-zone-left"
                        title="Drag to turn page back"
                        onPointerDown={e => startDrag(e.nativeEvent, 'prev')} />
                    )}
                    <div className="page-curl-corner" />
                  </div>
                )}

                {/* Flipping leaf */}
                {isInteracting && (
                  <div className={leafClass} style={leafStyle}>
                    <div className="leaf-face leaf-front">
                      <img src={pages[leafFront]} alt="" draggable={false} className="book-img" />
                      <div className="leaf-shade-front" />
                    </div>
                    <div className="leaf-face leaf-back">
                      <img src={pages[leafBack]} alt="" draggable={false} className="book-img" />
                      <div className="leaf-shade-back" />
                    </div>
                  </div>
                )}

                <div className="book-spine" />
              </div>
            </TransformComponent>

            <button className={`nav-arrow nav-arrow-right${isLast || isZoomed ? ' nav-arrow-hidden' : ''}`}
              onClick={() => autoFlip('next')} disabled={isLast} aria-label="Next page">
              <ChevronRight size={26} strokeWidth={2} />
            </button>
          </div>

          {/* ── Footer ── */}
          <footer className="reader-footer">
            <span className="page-counter">{currentPage + 1} / {pages.length}</span>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <div className="page-dots">
              {pages.map((_, i) => (
                <button key={i}
                  className={`page-dot${i === currentPage ? ' page-dot-active' : ''}`}
                  onClick={() => { if (!isInteracting && !isZoomed && i !== currentPage) autoFlip(i > currentPage ? 'next' : 'prev'); }}
                  aria-label={`Page ${i + 1}`} />
              ))}
            </div>
          </footer>
        </div>
      )}
    </TransformWrapper>
  );
}