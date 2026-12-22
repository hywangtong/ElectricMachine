'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Grid2X2,
  Home,
  Maximize,
  Minimize,
  Play,
  X,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  appendixChapter,
  chapters,
  slides,
  type Slide,
} from '@/content/course';
import { ChapterGalaxy } from '@/components/chapter-galaxy';
import { ElectrificationTrend } from '@/components/electrification-trend';
import { EvLesson, type EvPage } from '@/components/ev-roadmap';
import { ShipPodExplainer } from '@/components/ship-pod-explainer';
import { DistributedPropulsion } from '@/components/distributed-propulsion';
import { MotorAdvantagesLesson } from '@/components/motor-advantages-lesson';
import { MotorHistoryLesson } from '@/components/motor-history-lesson';
import {
  LoadCharacteristicLesson,
  LoadCharacteristicSummary,
} from '@/components/load-characteristic-lesson';
import { ConstantPowerStabilityLesson } from '@/components/constant-power-stability-lesson';
import { InductionStabilityLesson } from '@/components/induction-stability-lesson';
import {
  SpeedControlLesson,
  SpeedControlSummary,
} from '@/components/speed-control-lesson';
import {
  VoltageSpeedControlLesson,
  VoltageSpeedControlSummary,
} from '@/components/voltage-speed-control-lesson';
import { InductionSpeedControlSummary } from '@/components/induction-speed-control-summary';
import {
  FieldSpeedControlLesson,
  FieldSpeedControlSummary,
} from '@/components/field-speed-control-lesson';
const number = (n: number) => String(n).padStart(2, '0');
const courseSections = [...chapters, appendixChapter];

const shuntPages = ['principle', 'buildup', 'critical', 'load'] as const;
type ShuntPage = (typeof shuntPages)[number];
const shuntAnchorId = 'dc-generator-shunt-principle';
const isShuntPage = (value: unknown): value is ShuntPage =>
  shuntPages.some((page) => page === value);
const findShuntTab = (id: string): ShuntPage | undefined =>
  shuntPages.find((page) => id === `dc-generator-shunt-${page}`);

function ShuntGeneratorFrame({
  page,
  title,
  onSelect,
}: {
  page: ShuntPage;
  title: string;
  onSelect: (page: ShuntPage) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const showPage = useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      { type: 'dc-shunt-page', page },
      window.location.origin,
    );
  }, [page]);
  useEffect(showPage, [showPage]);
  useEffect(() => {
    const select = (event: MessageEvent) => {
      if (
        event.origin === window.location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data?.type === 'dc-shunt-select' &&
        isShuntPage(event.data.page)
      )
        onSelect(event.data.page);
    };
    window.addEventListener('message', select);
    return () => window.removeEventListener('message', select);
  }, [onSelect]);
  return (
    <iframe
      ref={frame}
      src="/dc-generator-shunt.html"
      onLoad={showPage}
      title={title}
      className="embed-frame"
    />
  );
}

function MaxwellDetailFrame({ url, title }: { url: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const law = new URL(url, 'http://localhost').searchParams.get('law');
  const showLaw = useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      { type: 'maxwell-law', law },
      window.location.origin,
    );
  }, [law]);

  useEffect(showLaw, [showLaw]);

  return (
    <iframe
      ref={frame}
      src="/magnetic-maxwell-detail.html"
      onLoad={showLaw}
      title={title}
      className="embed-frame"
    />
  );
}

type PhaseTest = 'no-load' | 'short-circuit';
const phaseTestSlideId = 'transformers-three-phase-tests';
const yd1SlideId = 'transformers-yd1-exercise';
const yd1AlternateId = 'transformers-yd1-alternate-exercise';
const phaseNoLoadId = 'transformers-three-phase-no-load-test';
const phaseShortCircuitId = 'transformers-three-phase-short-circuit-test';

function ThreePhaseTestFrame({
  url,
  title,
  test,
}: {
  url: string;
  title: string;
  test: PhaseTest;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const showTest = useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      { type: 'transformer-phase-test', test },
      window.location.origin,
    );
  }, [test]);
  useEffect(showTest, [showTest]);
  useEffect(() => {
    const select = (event: MessageEvent) => {
      if (
        event.origin !== window.location.origin ||
        event.source !== frame.current?.contentWindow ||
        event.data?.type !== 'transformer-phase-test-select'
      )
        return;
      if (event.data.test === 'no-load') window.location.hash = phaseNoLoadId;
      if (event.data.test === 'short-circuit')
        window.location.hash = phaseShortCircuitId;
    };
    window.addEventListener('message', select);
    return () => window.removeEventListener('message', select);
  }, []);
  return (
    <iframe
      ref={frame}
      src={url}
      onLoad={showTest}
      title={title}
      className="embed-frame"
    />
  );
}

type IntroTabSlide = Extract<Slide, { kind: 'ev' }>;

const introTabAnchorId = 'introduction-ev-principle';
const regulationAnchorId = 'transformers-voltage-regulation';
const regulationPhasorId = 'transformers-voltage-regulation-phasors';
const isIntroTabbedSlide = (candidate: Slide): candidate is IntroTabSlide =>
  candidate.kind === 'ev';
const courseSlides = slides
  .filter(
    (candidate) =>
      !isIntroTabbedSlide(candidate) || candidate.id === introTabAnchorId,
  )
  .filter(
    (candidate) =>
      !findShuntTab(candidate.id) || candidate.id === shuntAnchorId,
  )
  .filter((candidate) => candidate.id !== regulationPhasorId)
  .map((candidate) =>
    candidate.id === introTabAnchorId
      ? { ...candidate, title: '新能源汽车技术路线' }
      : candidate.id === shuntAnchorId
        ? { ...candidate, title: '并励直流发电机：自励与运行实验' }
        : candidate,
  );

const findIntroTab = (id: string): EvPage | undefined => {
  const candidate = slides.find((item) => item.id === id);
  if (candidate && isIntroTabbedSlide(candidate)) return candidate.page;
  return undefined;
};

const findCourseIndex = (id: string) => {
  if (id === 'induction-machines-rotor-equation')
    id = 'induction-machines-stator-equation';
  const stableId =
    id === 'dc-motor-nameplate-example-solution'
      ? 'dc-motor-nameplate-example'
      : id === 'dc-drives-natural-characteristic-example-hardness'
        ? 'dc-drives-natural-characteristic-example'
        : id === 'dc-drives-starting-example-stages' ||
            id === 'dc-drives-starting-example-resistors'
          ? 'dc-drives-starting-example-current'
          : id === 'dc-drives-speed-control-example-load' ||
              id === 'dc-drives-speed-control-example-resistance'
            ? 'dc-drives-speed-control-example'
            : id === 'dc-drives-field-speed-example-roots'
              ? 'dc-drives-field-speed-example'
              : [
                    'dc-drives-braking-example-parameters',
                    'dc-drives-braking-example-stopping',
                    'dc-drives-braking-example-lowering',
                    'dc-drives-braking-example-characteristics',
                  ].includes(id)
                ? 'dc-drives-braking-example-question'
                : id;
  const containerId =
    stableId === yd1AlternateId
      ? yd1SlideId
      : stableId === regulationPhasorId
        ? regulationAnchorId
        : stableId === phaseNoLoadId || stableId === phaseShortCircuitId
          ? phaseTestSlideId
          : stableId;
  const directIndex = courseSlides.findIndex((item) => item.id === containerId);
  if (directIndex >= 0) return directIndex;
  if (findShuntTab(id))
    return courseSlides.findIndex((item) => item.id === shuntAnchorId);
  return findIntroTab(id)
    ? courseSlides.findIndex((item) => item.id === introTabAnchorId)
    : -1;
};

export default function CoursePlayer() {
  const [index, setIndex] = useState(0);
  const [introPage, setIntroPage] = useState<EvPage>('principle');
  const [shuntPage, setShuntPage] = useState<ShuntPage>('principle');
  const [phaseTest, setPhaseTest] = useState<PhaseTest>('no-load');
  const [yd1Alternate, setYd1Alternate] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [catalog, setCatalog] = useState(false);
  const [notice, setNotice] = useState('');
  const viewport = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [scale, setScale] = useState(0);
  const containerSlide = courseSlides[index];
  const activeIntroTab =
    containerSlide.id === introTabAnchorId
      ? slides.find(
          (candidate) =>
            isIntroTabbedSlide(candidate) && candidate.page === introPage,
        )
      : undefined;
  const activeShuntTab =
    containerSlide.id === shuntAnchorId
      ? slides.find(
          (candidate) => candidate.id === `dc-generator-shunt-${shuntPage}`,
        )
      : undefined;
  const slide = activeIntroTab ?? activeShuntTab ?? containerSlide;
  const activeTitle = slide.title;
  const chapter =
    slide.kind === 'home'
      ? undefined
      : courseSections.find((c) => c.id === slide.chapterId);
  const chapterIndex = chapter ? chapters.indexOf(chapter) : -1;
  const isAppendix = chapter?.id === appendixChapter.id;
  const chapterSlides = chapter
    ? courseSlides.filter(
        (s) => s.kind !== 'home' && s.chapterId === chapter.id,
      )
    : [courseSlides[0]];
  const localIndex = chapterSlides.findIndex((s) => s.id === containerSlide.id);
  const navigate = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(courseSlides.length - 1, next));
    if (courseSlides[clamped].id === introTabAnchorId)
      setIntroPage('principle');
    if (courseSlides[clamped].id === shuntAnchorId) setShuntPage('principle');
    if (courseSlides[clamped].id === phaseTestSlideId) setPhaseTest('no-load');
    setIndex(clamped);
    window.location.hash = courseSlides[clamped].id;
  }, []);
  const selectShuntTab = useCallback((page: ShuntPage) => {
    setShuntPage(page);
    const hash = `#dc-generator-shunt-${page}`;
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
  }, []);
  const jump = (id: string) => {
    const introTab = findIntroTab(id);
    const shuntTab = findShuntTab(id);
    const next = findCourseIndex(id);
    if (next < 0) return;
    if (introTab) {
      setIntroPage(introTab);
      setIndex(next);
      window.location.hash = id;
    } else if (shuntTab) {
      setShuntPage(shuntTab);
      setIndex(next);
      window.location.hash = id;
    } else {
      navigate(next);
    }
    setCatalog(false);
  };
  const togglePresentation = useCallback(async () => {
    if (presenting) {
      if (document.fullscreenElement)
        await document.exitFullscreen().catch(() => {});
      setPresenting(false);
      setNotice('');
    } else {
      setPresenting(true);
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        setNotice(
          '已进入课堂模式。此浏览器未允许全屏，可使用浏览器的全屏功能。',
        );
      }
    }
  }, [presenting]);
  useEffect(() => {
    if (!presenting) return;

    const cursor = encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24">
        <circle cx="12" cy="12" r="11" fill="#ff2424" opacity=".28" />
        <circle cx="12" cy="12" r="7.5" fill="#ff2424" stroke="white" />
      </svg>
    `);
    const style = document.createElement('style');
    // Use a native cursor so the red dot does not intercept input.
    style.textContent = `
      * {
        cursor: url("data:image/svg+xml,${cursor}") 12 12, auto !important;
      }
    `;
    document.head.appendChild(style);

    const frameStyles = new Map<Document, HTMLStyleElement>();
    const syncFrames = () => {
      const frameDocuments = new Set(
        Array.from(
          document.querySelectorAll('iframe'),
          (frame) => frame.contentDocument,
        ),
      );
      for (const [frameDocument, frameStyle] of frameStyles) {
        if (frameDocuments.has(frameDocument)) continue;
        frameStyle.remove();
        frameStyles.delete(frameDocument);
      }
      for (const frameDocument of frameDocuments) {
        if (!frameDocument?.head || frameStyles.has(frameDocument)) continue;
        const frameStyle = style.cloneNode(true) as HTMLStyleElement;
        frameDocument.head.appendChild(frameStyle);
        frameStyles.set(frameDocument, frameStyle);
      }
    };
    const handleFrameLoad = (event: Event) => {
      if (event.target instanceof HTMLIFrameElement) syncFrames();
    };

    document.addEventListener('load', handleFrameLoad, true);
    syncFrames();
    return () => {
      document.removeEventListener('load', handleFrameLoad, true);
      style.remove();
      for (const frameStyle of frameStyles.values()) frameStyle.remove();
    };
  }, [presenting]);
  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.slice(1);
      const introTab = findIntroTab(hash);
      if (introTab) setIntroPage(introTab);
      const shuntTab = findShuntTab(hash);
      if (shuntTab) setShuntPage(shuntTab);
      setPhaseTest(hash === phaseShortCircuitId ? 'short-circuit' : 'no-load');
      setYd1Alternate(hash === yd1AlternateId);
      const next = findCourseIndex(hash);
      setIndex(next < 0 ? 0 : next);
    };
    sync();
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    const fullscreen = () => {
      if (!document.fullscreenElement) setPresenting(false);
    };
    document.addEventListener('fullscreenchange', fullscreen);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
      document.removeEventListener('fullscreenchange', fullscreen);
    };
  }, []);
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setScale(
        Math.min(
          entry.contentRect.width / 1600,
          entry.contentRect.height / 900,
        ),
      ),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    document.title = `${activeTitle} · 电机与拖动`;
    const keydown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (
        catalog ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        target.closest('input, textarea, select, [contenteditable="true"]')
      )
        return;
      if (event.key === 'Escape' && presenting) {
        setPresenting(false);
        setNotice('');
        return;
      }
      if (event.key.toLowerCase() === 'f') {
        event.preventDefault();
        void togglePresentation();
        return;
      }
      if (event.key.toLowerCase() === 'm') {
        event.preventDefault();
        setCatalog(true);
        return;
      }
      if (event.key === ' ' && target.closest('button, a')) return;
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(event.key)) {
        event.preventDefault();
        navigate(index + 1);
      }
      if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key)) {
        event.preventDefault();
        navigate(index - 1);
      }
      if (event.key === 'Home') {
        event.preventDefault();
        navigate(0);
      }
      if (event.key === 'End') {
        event.preventDefault();
        navigate(courseSlides.length - 1);
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [activeTitle, catalog, index, navigate, presenting, togglePresentation]);

  return (
    <div className={`course-app ${presenting ? 'presenting' : ''}`}>
      <aside className="sidebar">
        <a className="brand" href="#home">
          <span className="brand-icon">
            <Zap size={23} />
          </span>
          <span>
            电机与拖动<small>ELECTRIC MACHINES & DRIVES</small>
          </span>
        </a>
        <div className="sidebar-label">
          教学讲义 <span>COURSE NOTES</span>
        </div>
        <button
          className={`nav-home ${index === 0 ? 'active' : ''}`}
          onClick={() => jump('home')}
          aria-current={index === 0 ? 'page' : undefined}
        >
          <Home size={18} />
          课程封面
          <ChevronRight size={15} />
        </button>
        <nav className="chapter-nav" aria-label="课程章节">
          {courseSections.map((c, i) => (
            <div key={c.id}>
              {(i === 0 || courseSections[i - 1].category !== c.category) && (
                <div className="nav-group">{c.category}</div>
              )}
              <button
                className={`chapter-link ${chapter?.id === c.id ? 'active' : ''}`}
                onClick={() => jump(c.id)}
                aria-current={chapter?.id === c.id ? 'location' : undefined}
              >
                <span className="nav-number">
                  {c.id === appendixChapter.id ? '附' : number(i + 1)}
                </span>
                <span>{c.title}</span>
                {chapter?.id === c.id && <span className="active-dot" />}
              </button>
              {chapter?.id === c.id && (
                <div className="subpages">
                  {chapterSlides.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => jump(s.id)}
                      className={s.id === containerSlide.id ? 'selected' : ''}
                      aria-current={
                        s.id === containerSlide.id ? 'page' : undefined
                      }
                    >
                      {s.kind === 'chapter' ? '章节导入' : s.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <BookOpen size={18} />
          <div>
            从原理到应用<small>7 个章节 · 2 篇附页</small>
          </div>
        </div>
      </aside>
      <main className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <BookOpen size={17} />
            <span>电机与拖动</span>
            <span className="crumb-slash">/</span>
            <strong>{chapter?.title || '课程封面'}</strong>
          </div>
          <div className="top-actions">
            <Button
              variant="ghost"
              className="toolbar-button"
              onClick={() => setCatalog(true)}
              title="课程目录（M）"
            >
              <Grid2X2 />
              <span>课程目录</span>
            </Button>
            <Button
              className="present-button"
              onClick={togglePresentation}
              title="全屏演示（F）"
            >
              <Play />
              <span>开始演示</span>
            </Button>
          </div>
        </header>
        <div className="stage-area">
          <div className="stage-meta">
            <span>
              <span className="status-dot" />
              课堂讲义 <span className="meta-divider">/</span>{' '}
              {isAppendix
                ? 'SUPPLEMENTARY READING'
                : chapter
                  ? `CHAPTER ${number(chapterIndex + 1)}`
                  : 'COURSE OVERVIEW'}
            </span>
            <span>
              16:9 <span className="meta-divider">·</span>{' '}
              {isAppendix
                ? '附页入口'
                : slide.kind === 'home'
                  ? '课程封面'
                  : slide.kind === 'chapter'
                    ? '章节导入'
                    : slide.kind === 'teachers'
                      ? '教师简介'
                      : slide.kind === 'video'
                        ? '视频导入'
                        : slide.kind === 'embed'
                          ? '互动图解'
                          : slide.kind === 'assessment'
                            ? '考核方案'
                            : slide.kind === 'question'
                              ? '课堂思考'
                              : slide.kind === 'trend'
                                ? '趋势示意'
                                : slide.kind === 'load-characteristic' ||
                                    slide.kind === 'load-characteristic-summary'
                                  ? '互动图解'
                                  : slide.kind === 'speed-control' ||
                                      slide.kind ===
                                        'constant-power-stability' ||
                                      slide.kind === 'induction-stability' ||
                                      slide.kind === 'speed-control-summary' ||
                                      slide.kind === 'voltage-speed-control' ||
                                      slide.kind ===
                                        'voltage-speed-control-summary' ||
                                      slide.kind ===
                                        'induction-speed-control-summary' ||
                                      slide.kind === 'field-speed-control' ||
                                      slide.kind ===
                                        'field-speed-control-summary'
                                    ? '互动图解'
                                    : slide.kind === 'motor-advantage'
                                      ? '互动图解'
                                      : slide.kind === 'outline'
                                        ? '内容提纲'
                                        : '课堂讲义'}
            </span>
          </div>
          <div
            className="slide-viewport"
            ref={viewport}
            onTouchStart={(e) => {
              const t = e.touches[0];
              touchStart.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchEnd={(e) => {
              const start = touchStart.current;
              touchStart.current = null;
              if (
                !start ||
                catalog ||
                (e.target as HTMLElement).closest('button, a')
              )
                return;
              const dx = e.changedTouches[0].clientX - start.x;
              const dy = e.changedTouches[0].clientY - start.y;
              if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5)
                navigate(index + (dx < 0 ? 1 : -1));
            }}
          >
            <article
              className={`slide slide-${slide.kind}`}
              aria-label={`第 ${index + 1} 页：${activeTitle}`}
              style={{
                transform: `translate(-50%, -50%) scale(${scale})`,
                visibility: scale ? 'visible' : 'hidden',
              }}
            >
              <div className="slide-top">
                <span>
                  <span className="tiny-mark" />
                  电机与拖动
                </span>
                <span>
                  {chapter ? chapter.english : 'ELECTRIC MACHINES & DRIVES'}
                </span>
              </div>
              {slide.kind === 'home' ? (
                <>
                  <div className="cover-body">
                    <section className="cover-copy">
                      <div className="eyebrow">
                        <span />
                        电气工程 · 专业基础课程
                      </div>
                      <h1>
                        电机与拖动
                        <span>
                          Electric Machines
                          <br />& Drives
                        </span>
                      </h1>
                      <p className="cover-description">
                        理解电磁能量转换
                        <br />
                        掌握电机运行与电力拖动的基本规律
                      </p>
                      <div className="cover-actions">
                        <Button
                          className="slide-primary"
                          onClick={() => jump(chapters[0].id)}
                        >
                          进入课程
                          <ArrowRight />
                        </Button>
                        <button
                          className="text-action"
                          onClick={() => setCatalog(true)}
                        >
                          浏览章节 <span>↗</span>
                        </button>
                      </div>
                    </section>
                    <ChapterGalaxy onNavigate={jump} />
                  </div>
                  <div className="course-strip">
                    <span className="strip-label">学习路径</span>
                    <span>磁路基础</span>
                    <ArrowRight />
                    <span>电机原理</span>
                    <ArrowRight />
                    <span>运行分析</span>
                    <ArrowRight />
                    <span>电力拖动</span>
                    <span className="strip-count">
                      07 <small>CHAPTERS</small>
                    </span>
                  </div>
                </>
              ) : (
                chapter && (
                  <>
                    {slide.kind === 'chapter' ? (
                      <div className="chapter-body">
                        <div className="chapter-copy">
                          <div className="eyebrow">
                            <span />
                            {`CHAPTER ${number(chapterIndex + 1)}`}{' '}
                            <b>{chapter.category}</b>
                          </div>
                          <h1>{chapter.title}</h1>
                          <p className="chapter-question">{chapter.question}</p>
                          <Button
                            className="slide-primary"
                            onClick={() => navigate(index + 1)}
                          >
                            {chapter.teachers ? '认识授课教师' : '本章内容'}
                            <ArrowRight />
                          </Button>
                        </div>
                        <section className="objectives">
                          <span className="giant-number">
                            {number(chapterIndex + 1)}
                          </span>
                          <h2>
                            学习目标 <small>LEARNING OBJECTIVES</small>
                          </h2>
                          {chapter.objectives.map((goal, i) => (
                            <p key={goal}>
                              <span>{number(i + 1)}</span>
                              {goal}
                            </p>
                          ))}
                        </section>
                      </div>
                    ) : slide.kind === 'teachers' ? (
                      <div className="teachers-body">
                        <div className="eyebrow">
                          <span />
                          COURSE INSTRUCTORS <b>授课教师</b>
                        </div>
                        <div className="teachers-heading">
                          <h1>教师简介</h1>
                          <Button
                            className="slide-primary"
                            onClick={() => navigate(index + 1)}
                          >
                            本章内容 <ArrowRight />
                          </Button>
                        </div>
                        <div className="teacher-grid">
                          {chapter.teachers?.map((teacher) => (
                            <section
                              className="teacher-card"
                              key={teacher.name}
                            >
                              <header>
                                <h2>{teacher.name}</h2>
                                <p>{teacher.role}</p>
                              </header>
                              <dl>
                                {teacher.details.map((detail) => (
                                  <div key={detail.title}>
                                    <dt>{detail.title}</dt>
                                    <dd>{detail.description}</dd>
                                  </div>
                                ))}
                              </dl>
                            </section>
                          ))}
                        </div>
                      </div>
                    ) : slide.kind === 'ev' ? (
                      <EvLesson
                        key={slide.id}
                        page={slide.page}
                        onNavigate={jump}
                      />
                    ) : slide.kind === 'motor-history' ? (
                      <MotorHistoryLesson page={slide.page} />
                    ) : slide.kind === 'pod' ? (
                      <ShipPodExplainer view={slide.view} />
                    ) : slide.kind === 'assessment' ? (
                      <div className="assessment-body">
                        <div className="eyebrow">
                          <span />
                          COURSE ASSESSMENT <b>考核方案</b>
                        </div>
                        <div className="assessment-heading">
                          <div>
                            <h1>{slide.title}</h1>
                            <p>过程性评价与期末考核相结合</p>
                          </div>
                          <span>总评构成 · 100%</span>
                        </div>
                        <div className="assessment-layout">
                          <section className="assessment-table-card">
                            <table>
                              <thead>
                                <tr>
                                  <th>考核环节</th>
                                  <th>考核要求</th>
                                  <th>成绩占比</th>
                                </tr>
                              </thead>
                              <tbody>
                                {slide.rows.map((row) => (
                                  <tr
                                    key={row.stage}
                                    className={
                                      row.stage === '合计'
                                        ? 'assessment-total'
                                        : undefined
                                    }
                                  >
                                    <th scope="row">{row.stage}</th>
                                    <td>{row.requirement}</td>
                                    <td className="assessment-weight">
                                      {row.weight}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </section>
                          <section className="online-learning-card">
                            <div className="online-learning-heading">
                              <div>
                                <span>平时作业 · 15%</span>
                                <h2>智慧树在线学习</h2>
                              </div>
                              <strong>共享课</strong>
                            </div>
                            <div className="learning-paths">
                              <a
                                href={slide.platform.webUrl}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <span>01</span>
                                <div>
                                  <small>网页端</small>
                                  www.zhihuishu.com
                                </div>
                                <ArrowRight />
                              </a>
                              <div>
                                <span>02</span>
                                <div>
                                  <small>APP 端</small>
                                  {slide.platform.appName}
                                </div>
                              </div>
                            </div>
                            <div className="learning-login">
                              <p>
                                <span>登录</span>
                                {slide.platform.loginGuide}
                              </p>
                              <p>
                                <span>首次密码</span>
                                <code>{slide.platform.firstPassword}</code>
                              </p>
                              <p>
                                <span>加入学习</span>
                                {slide.platform.courseGuide}
                              </p>
                            </div>
                            <div className="learning-alert">
                              <strong>特别提醒</strong>
                              必须通过弹屏推送课程，点击确认课程，
                              <b>不可以自己搜索！</b>
                            </div>
                            <p className="shared-course-note">
                              正确的课程角标：
                              <strong>共享课！共享课！共享课！</strong>
                            </p>
                            <p className="returning-note">
                              <strong>已登录过？</strong>
                              {slide.platform.returningGuide}
                            </p>
                          </section>
                        </div>
                      </div>
                    ) : slide.kind === 'embed' ? (
                      <div
                        className={`embed-body${slide.embedUrl.startsWith('/magnetic-') || slide.embedUrl === '/dc-machine-uses-types.html' || slide.embedUrl === '/dc-machine-constants-relation.html' || slide.embedUrl.startsWith('/dc-motor-') || slide.embedUrl.startsWith('/dc-generator-') || slide.embedUrl.startsWith('/transformer-classification.html') || slide.embedUrl === '/transformer-working-principle.html' || slide.embedUrl === '/transformer-voltage-leakage.html' || slide.embedUrl === '/transformer-voltage-ratio.html' || slide.embedUrl === '/transformer-current-ratio.html' || slide.embedUrl === '/transformer-impedance-transformation.html' || slide.embedUrl === '/transformer-impedance-matching-example.html' || slide.embedUrl === '/transformer-three-phase.html' || slide.embedUrl === '/transformer-three-phase-connections.html' || slide.embedUrl.startsWith('/transformer-vector-group.html') || slide.embedUrl.startsWith('/transformer-yy0-exercise.html') || slide.embedUrl === '/transformer-core-lamination.html' || slide.embedUrl.startsWith('/transformer-rated-') || slide.embedUrl === '/transformer-equivalent-circuit-referral.html' || slide.embedUrl === '/transformer-t-equivalent-circuit.html' || slide.embedUrl === '/transformer-simplified-equivalent-circuit.html' || slide.embedUrl === '/transformer-equivalent-circuit-example.html' || slide.embedUrl === '/transformer-three-phase-test-example.html' || slide.embedUrl === '/transformer-basic-equations.html' || slide.embedUrl === '/transformer-inductive-load-phasors.html' || slide.embedUrl === '/transformer-external-characteristic.html' || slide.embedUrl.startsWith('/transformer-voltage-regulation') || slide.embedUrl === '/transformer-power-losses.html' || slide.embedUrl === '/transformer-efficiency.html' || slide.embedUrl === '/transformer-efficiency-characteristic.html' || slide.embedUrl === '/transformer-regulation-efficiency-example.html' || slide.embedUrl === '/induction-rotating-field.html' || slide.embedUrl === '/induction-winding-fields.html' || slide.embedUrl === '/induction-synchronous-speed.html' || slide.embedUrl === '/induction-multipole-field.html' || slide.embedUrl === '/induction-phase-sequence.html' || slide.embedUrl === '/induction-working-principle.html' || slide.embedUrl === '/induction-current-components.html' || slide.embedUrl === '/induction-slip-states.html' || slide.embedUrl === '/induction-speed-example.html' || slide.embedUrl === '/induction-rated-current-example.html' || slide.embedUrl === '/induction-motor-anatomy.html' || slide.embedUrl === '/induction-stator-winding.html' || slide.embedUrl === '/induction-rotor.html' || slide.embedUrl === '/induction-nameplate.html' || slide.embedUrl === '/induction-nameplate-example.html' || slide.embedUrl === '/induction-rotor-emf-example.html' || slide.embedUrl === '/induction-mmf-balance.html' || slide.embedUrl === '/induction-equivalent-referral.html' || slide.embedUrl === '/induction-frequency-referral.html' || slide.embedUrl === '/induction-equivalent-circuits.html' || slide.embedUrl === '/induction-circuit-operating-states.html' || slide.embedUrl === '/induction-equivalent-circuit-example.html' || slide.embedUrl === '/induction-basic-equations.html' || slide.embedUrl === '/induction-phasors.html' || slide.embedUrl === '/induction-flux.html' || slide.embedUrl === '/induction-transformer-analogy.html' || slide.embedUrl === '/induction-no-load.html' || slide.embedUrl === '/induction-stator-equation.html' || slide.embedUrl === '/induction-rotor-relations.html' || slide.embedUrl === '/induction-power-losses.html' || slide.embedUrl === '/induction-reduced-voltage-starting.html' || slide.embedUrl === '/induction-star-delta-starting.html' || slide.embedUrl === '/induction-autotransformer-starting.html' || slide.embedUrl === '/induction-starting-resistance-example.html' || slide.embedUrl === '/induction-variable-frequency-example.html' || slide.embedUrl === '/induction-pole-speed-example.html' || slide.embedUrl === '/induction-voltage-speed-example.html' || slide.embedUrl === '/induction-motor-starting.html' || slide.embedUrl === '/induction-rotor-resistance-starting.html' || slide.embedUrl === '/induction-rotor-resistance-starting-calculation.html' || slide.embedUrl === '/induction-rotor-stepped-starting.html' || slide.embedUrl.startsWith('/induction-rotor-starting-') || slide.embedUrl.startsWith('/induction-mechanical-characteristic-') ? ' embed-maxwell' : ''}${slide.embedUrl === '/ship-power-eli5.html' ? ' embed-ship-power' : ''}`}
                      >
                        {findShuntTab(slide.id) ? (
                          <ShuntGeneratorFrame
                            page={shuntPage}
                            title={slide.title}
                            onSelect={selectShuntTab}
                          />
                        ) : slide.id === phaseTestSlideId ? (
                          <ThreePhaseTestFrame
                            url={slide.embedUrl}
                            title={slide.title}
                            test={phaseTest}
                          />
                        ) : slide.embedUrl.startsWith(
                            '/magnetic-maxwell-detail.html',
                          ) ? (
                          <MaxwellDetailFrame
                            url={slide.embedUrl}
                            title={slide.title}
                          />
                        ) : (
                          <iframe
                            key={
                              slide.id.startsWith('dc-motor-structure-') ||
                              slide.id.startsWith('dc-generator-emf-') ||
                              slide.id.startsWith('dc-motor-series-') ||
                              slide.id.startsWith('dc-drives-') ||
                              slide.id.startsWith(
                                'transformers-classification-',
                              ) ||
                              slide.id === 'transformers-three-phase' ||
                              slide.id ===
                                'transformers-three-phase-connections' ||
                              slide.id.startsWith(
                                'transformers-vector-group',
                              ) ||
                              slide.embedUrl.startsWith(
                                '/transformer-yy0-exercise.html',
                              ) ||
                              slide.id === 'transformers-core-lamination' ||
                              slide.id.startsWith('transformers-rated-') ||
                              slide.id ===
                                'transformers-equivalent-circuit-referral' ||
                              slide.id ===
                                'transformers-t-equivalent-circuit' ||
                              slide.id ===
                                'transformers-simplified-equivalent-circuit' ||
                              slide.id ===
                                'transformers-equivalent-circuit-example' ||
                              slide.id === 'transformers-basic-equations' ||
                              slide.id ===
                                'transformers-inductive-load-phasors' ||
                              slide.id ===
                                'transformers-external-characteristic' ||
                              slide.id.startsWith(
                                'transformers-voltage-regulation',
                              ) ||
                              slide.id === 'transformers-efficiency' ||
                              slide.id ===
                                'induction-machines-rotating-field' ||
                              slide.id ===
                                'induction-machines-winding-fields' ||
                              slide.id ===
                                'induction-machines-synchronous-speed' ||
                              slide.id ===
                                'induction-machines-multipole-field' ||
                              slide.id ===
                                'induction-machines-phase-sequence' ||
                              slide.id ===
                                'induction-machines-working-principle' ||
                              slide.id ===
                                'induction-machines-current-components' ||
                              slide.id === 'induction-machines-slip-states' ||
                              slide.id ===
                                'induction-machines-transformer-analogy' ||
                              slide.id === 'induction-machines-mmf-balance' ||
                              slide.id ===
                                'induction-machines-equivalent-referral' ||
                              slide.id ===
                                'induction-machines-frequency-referral' ||
                              slide.id ===
                                'induction-machines-equivalent-circuits' ||
                              slide.id ===
                                'induction-machines-equivalent-circuit-example' ||
                              slide.id ===
                                'induction-machines-basic-equations' ||
                              slide.id === 'induction-machines-phasors' ||
                              slide.id === 'induction-machines-no-load' ||
                              slide.id ===
                                'induction-machines-stator-equation' ||
                              slide.id ===
                                'induction-machines-rotor-relations' ||
                              slide.id ===
                                'induction-machines-rotor-emf-example' ||
                              slide.id ===
                                'induction-machines-rotor-equation' ||
                              slide.id === 'induction-machines-anatomy' ||
                              slide.id === 'induction-machines-rotor' ||
                              slide.id ===
                                'induction-machines-reduced-voltage-starting' ||
                              slide.id ===
                                'induction-drives-star-delta-starting' ||
                              slide.id ===
                                'induction-drives-autotransformer-starting' ||
                              slide.id ===
                                'induction-drives-starting-resistance-example' ||
                              slide.id ===
                                'induction-drives-variable-frequency-example' ||
                              slide.id ===
                                'induction-drives-pole-speed-example' ||
                              slide.id ===
                                'induction-drives-voltage-speed-example' ||
                              slide.id ===
                                'induction-drives-rotor-resistance-starting-calculation' ||
                              slide.id ===
                                'induction-drives-rotor-stepped-starting' ||
                              slide.id.startsWith(
                                'induction-drives-rotor-starting-',
                              ) ||
                              slide.id.startsWith(
                                'induction-drives-electromagnetic-torque',
                              ) ||
                              slide.id ===
                                'induction-drives-mechanical-characteristic-derivation' ||
                              slide.id ===
                                'induction-drives-mechanical-characteristic-intersections' ||
                              slide.id ===
                                'induction-drives-mechanical-characteristic-natural' ||
                              slide.id ===
                                'induction-drives-mechanical-characteristic-voltage' ||
                              slide.id ===
                                'induction-drives-mechanical-characteristic-rotor-resistance' ||
                              slide.id ===
                                'induction-drives-mechanical-characteristic-frequency' ||
                              slide.id ===
                                'induction-drives-variable-frequency' ||
                              slide.id ===
                                'induction-drives-mechanical-characteristic-pole-changing' ||
                              slide.id === 'dc-motor-field-loss'
                                ? slide.id
                                : undefined
                            }
                            src={
                              slide.id === yd1SlideId && yd1Alternate
                                ? `${slide.embedUrl}&mode=reverse-alternate`
                                : slide.embedUrl
                            }
                            title={slide.title}
                            className="embed-frame"
                          />
                        )}
                      </div>
                    ) : slide.kind === 'video' ? (
                      <div className="video-body">
                        <div className="eyebrow">
                          <span />
                          {slide.eyebrow.label} <b>{slide.eyebrow.topic}</b>
                        </div>
                        <div className="video-heading">
                          <div>
                            <h1>{slide.title}</h1>
                            <p>{slide.lead}</p>
                          </div>
                          <a
                            href={slide.externalUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            无法播放？在 Bilibili 打开
                            <ArrowRight />
                          </a>
                        </div>
                        <div className="video-frame">
                          <iframe
                            src={slide.videoUrl}
                            title={slide.videoTitle}
                            allow="autoplay; fullscreen; picture-in-picture"
                            allowFullScreen
                            referrerPolicy="strict-origin-when-cross-origin"
                          />
                        </div>
                      </div>
                    ) : slide.kind === 'question' ? (
                      <div className="question-body">
                        <div className="eyebrow">
                          <span />
                          THINK ABOUT IT <b>课堂思考</b>
                        </div>
                        <div className="question-mark" aria-hidden="true">
                          ?
                        </div>
                        <p className="question-kicker">
                          看完视频，先别急着翻页
                        </p>
                        <h1>{slide.prompt}</h1>
                        <div className="question-rule">
                          <span />
                          从你身边正在运动的事物开始找
                          <span />
                        </div>
                      </div>
                    ) : slide.kind === 'trend' ? (
                      <ElectrificationTrend />
                    ) : slide.kind === 'load-characteristic' ? (
                      <LoadCharacteristicLesson load={slide.load} />
                    ) : slide.kind === 'load-characteristic-summary' ? (
                      <LoadCharacteristicSummary onNavigate={jump} />
                    ) : slide.kind === 'speed-control' ? (
                      <SpeedControlLesson />
                    ) : slide.kind === 'constant-power-stability' ? (
                      <ConstantPowerStabilityLesson />
                    ) : slide.kind === 'induction-stability' ? (
                      <InductionStabilityLesson />
                    ) : slide.kind === 'speed-control-summary' ? (
                      <SpeedControlSummary />
                    ) : slide.kind === 'voltage-speed-control' ? (
                      <VoltageSpeedControlLesson />
                    ) : slide.kind === 'voltage-speed-control-summary' ? (
                      <VoltageSpeedControlSummary />
                    ) : slide.kind === 'induction-speed-control-summary' ? (
                      <InductionSpeedControlSummary />
                    ) : slide.kind === 'field-speed-control' ? (
                      <FieldSpeedControlLesson />
                    ) : slide.kind === 'field-speed-control-summary' ? (
                      <FieldSpeedControlSummary />
                    ) : slide.kind === 'motor-advantage' ? (
                      <MotorAdvantagesLesson advantage={slide.advantage} />
                    ) : (
                      <div
                        className={`outline-body${slide.kind === 'content' && slide.explainer ? ' propulsion-content' : ''}`}
                      >
                        <div className="eyebrow">
                          <span />
                          {isAppendix
                            ? 'SUPPLEMENTARY READING'
                            : `CHAPTER ${number(chapterIndex + 1)}`}{' '}
                          <b>{chapter.title}</b>
                        </div>
                        <h1>
                          {slide.kind === 'content' ? slide.title : '本章内容'}
                        </h1>
                        <p className="outline-lead">
                          {slide.kind === 'content'
                            ? slide.lead
                            : chapter.question}
                        </p>
                        {slide.kind === 'content' && slide.explainer ? (
                          <DistributedPropulsion points={slide.points} />
                        ) : (
                          <div className="topic-grid">
                            {(slide.kind === 'content'
                              ? slide.points
                              : chapter.topics
                            ).map((topic, i) => (
                              <section className="topic" key={topic.title}>
                                <span>{number(i + 1)}</span>
                                <div>
                                  <h2>{topic.title}</h2>
                                  <p>{topic.description}</p>
                                </div>
                              </section>
                            ))}
                          </div>
                        )}
                        {slide.kind === 'content' && slide.links && (
                          <nav
                            className="content-links"
                            aria-label="视频与参考资料"
                          >
                            {slide.links.map((link) => (
                              <a
                                key={link.url}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                {link.kind === 'video' ? (
                                  <Play />
                                ) : (
                                  <BookOpen />
                                )}
                                <span>{link.title}</span>
                                <ArrowRight />
                              </a>
                            ))}
                          </nav>
                        )}
                        {slide.kind === 'content' && slide.note && (
                          <p className="content-note">{slide.note}</p>
                        )}
                        {slide.kind === 'outline' && (
                          <div className="outline-note">
                            <span />
                            {chapter.id === 'introduction'
                              ? '本章学习路线 · 学习要求 → 应用案例 → 电机优势 → 发展历史'
                              : chapter.id === 'magnetic-circuits'
                                ? '本章学习路线 · 电磁规律 → 铁心特性 → 磁路与气隙 → 交流铁耗与叠片'
                                : '章节提纲 · 详细教学内容将陆续补充'}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )
              )}
              <footer className="slide-footer">
                <span>
                  {isAppendix
                    ? '附页 / 变压器交互阅读'
                    : chapter
                      ? `${number(chapterIndex + 1)} / ${chapter.title}`
                      : '课程讲义 / COURSE NOTES'}
                </span>
                <span>
                  {slide.kind === 'home'
                    ? '电磁 · 能量 · 运动'
                    : `${number(localIndex + 1)} / ${number(chapterSlides.length)}`}
                </span>
              </footer>
            </article>
          </div>
          <footer className="player-controls">
            <div className="key-hint">
              <kbd>←</kbd>
              <kbd>→</kbd>
              <span>翻页</span>
              <span className="hint-divider" />
              <kbd>F</kbd>
              <span>全屏</span>
            </div>
            <div className="paging">
              <Button
                variant="ghost"
                size="icon"
                aria-label="上一页"
                disabled={index === 0}
                onClick={() => navigate(index - 1)}
              >
                <ChevronLeft />
              </Button>
              <span>
                <b>{number(index + 1)}</b> / {number(courseSlides.length)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="下一页"
                disabled={index === courseSlides.length - 1}
                onClick={() => navigate(index + 1)}
              >
                <ChevronRight />
              </Button>
            </div>
            <button
              className="next-label"
              onClick={() => navigate(index + 1)}
              disabled={index === courseSlides.length - 1}
            >
              {index === courseSlides.length - 1
                ? '已到最后一页'
                : `下一页 · ${courseSlides[index + 1].title}`}
              <ArrowRight size={16} />
            </button>
          </footer>
        </div>
        <progress
          className="progress-track"
          aria-label="课程页数"
          max={courseSlides.length}
          value={index + 1}
        />
      </main>
      {presenting && (
        <div className="presentation-dock">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(index - 1)}
            disabled={index === 0}
            aria-label="上一页"
          >
            <ArrowLeft />
          </Button>
          <span>
            {index + 1} / {courseSlides.length}
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(index + 1)}
            disabled={index === courseSlides.length - 1}
            aria-label="下一页"
          >
            <ArrowRight />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCatalog(true)}
            aria-label="课程目录"
          >
            <Grid2X2 />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={togglePresentation}
            aria-label="退出演示"
          >
            <Minimize />
          </Button>
        </div>
      )}
      {notice && (
        <output className="notice">
          {notice}
          <button onClick={() => setNotice('')} aria-label="关闭提示">
            <X size={16} />
          </button>
        </output>
      )}
      <span className="sr-only" aria-live="polite">
        第 {index + 1} 页，共 {courseSlides.length} 页，{activeTitle}
      </span>
      <Dialog open={catalog} onOpenChange={setCatalog}>
        <DialogContent className="catalog-dialog">
          <DialogTitle>课程目录</DialogTitle>
          <DialogDescription>
            电机与拖动 · 选择章节进入课堂讲义
          </DialogDescription>
          <button className="catalog-home" onClick={() => jump('home')}>
            <Home size={18} />
            课程封面
            <ArrowRight size={18} />
          </button>
          <div className="catalog-list">
            {courseSections.map((c, i) => (
              <button key={c.id} onClick={() => jump(c.id)}>
                <span>
                  {c.id === appendixChapter.id ? '附' : number(i + 1)}
                </span>
                <div>
                  <strong>{c.title}</strong>
                  <small>{c.english}</small>
                </div>
                {chapter?.id === c.id ? (
                  <Check size={18} />
                ) : (
                  <ArrowRight size={18} />
                )}
              </button>
            ))}
          </div>
          <p className="catalog-tip">
            <Maximize size={15} />按 F 全屏演示，按 M 打开目录
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
