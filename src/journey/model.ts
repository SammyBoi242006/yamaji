import type { ChapterRoadmap, CourseProgress, CourseRoadmap, LessonRoadmap } from "../../supabase/functions/_shared/course";

const sections = [
  { title: "First Steps", japanese: "はじめの一歩", chapters: ["writing", "identity", "first-sounds", "first-words"], outcome: "Read kana and introduce yourself." },
  { title: "My World", japanese: "私の世界", chapters: ["relationships", "time", "places"], outcome: "Talk about people, time and familiar places." },
  { title: "Everyday Life", japanese: "日々の暮らし", chapters: ["routines", "shopping"], outcome: "Describe routines and handle everyday purchases." },
  { title: "Express Yourself", japanese: "思いを伝える", chapters: ["description", "past"], outcome: "Describe the world around you and talk about the past." },
  { title: "Connect Your Ideas", japanese: "考えをつなぐ", chapters: ["actions"], outcome: "Connect actions, make requests and describe ongoing events." },
  { title: "Japanese in Action", japanese: "実践の日本語", chapters: ["travel", "integrated"], outcome: "Use Japanese for directions, plans and everyday exchanges." },
];

export type Node = {
  id: string;
  title: string;
  outcome: string;
  kind: LessonRoadmap["kind"] | "checkpoint" | "challenge" | "final";
  lesson?: LessonRoadmap;
  practiceMinutes?: number;
  placement?: boolean;
  minutes?: number;
};

export type Unit = { id: string; title: string; number: number; chapter: ChapterRoadmap; nodes: Node[]; challenge?: Node };
export type Section = (typeof sections)[number] & { number: number; units: Unit[] };

export function buildJourney(course: CourseRoadmap): Section[] {
  if (course.id === "n5-speaking-preview" || course.id === "n5-japanese") return course.chapters.map((chapter, index) => {
    const units: Unit[] = [];
    for (const lesson of chapter.lessons) {
      const title = lesson.group ?? chapter.title;
      if (units.at(-1)?.title !== title) units.push({ id: chapter.id + "." + (units.length + 1),
        title, number: units.length + 1, chapter, nodes: [] });
      units.at(-1)!.nodes.push({ ...lesson, lesson });
    }
    units.at(-1)?.nodes.push({ id: "checkpoint:" + chapter.id, kind: "checkpoint",
      title: chapter.checkpointTitle ?? "Section Challenge", outcome: chapter.outcome });
    return { title: chapter.title, japanese: course.level, chapters: [chapter.id], outcome: course.preview ? course.description : chapter.outcome, number: index + 1, units };
  });
  return sections.map((section, index) => {
    const units: Unit[] = [];
    const chapters = course.playablePreview ? index === 0 ? course.chapters : [] : course.chapters.filter(item => section.chapters.includes(item.id));
    for (const chapter of chapters) {
      const count = course.playablePreview ? 1 : Math.max(1, Math.ceil(chapter.lessons.length / 6));
      const size = Math.ceil(chapter.lessons.length / count);
      for (let part = 0; part < count; part++) {
        const lessons = chapter.lessons.slice(part * size, (part + 1) * size);
        const nodes: Node[] = lessons.map(lesson => ({ ...lesson, lesson }));
        if (part === count - 1) {
          nodes.push({ id: 'checkpoint:' + chapter.id, kind: "checkpoint", title: chapter.checkpointTitle ?? "Unit checkpoint",
            outcome: chapter.outcome, practiceMinutes: chapter.practiceMinutes, minutes: chapter.checkpointMinutes, placement: chapter.placement });
          if (chapter === course.chapters.at(-1) && (course.hasFinal ?? true)) {
            nodes.push({ id: "final", kind: "final", title: course.finalTitle ?? "Final assessment", outcome: course.description });
          }
        }
        const challenge: Node | undefined = chapter.challenge && part === 0 ? {
          id: 'challenge:' + chapter.id, kind: "challenge", title: chapter.title + " challenge", outcome: chapter.outcome,
        } : undefined;
        units.push({ id: chapter.id + "." + (part + 1), title: lessons[0]?.group && count > 1 ? lessons[0].group : chapter.title,
          number: units.length + 1, chapter, nodes, challenge });
      }
    }
    return { ...section, outcome: course.playablePreview && index === 0 ? course.description : section.outcome, number: index + 1, units };
  });
}

export type NodeStatus = "current" | "available" | "completed" | "verified" | "in-progress" | "reinforce" | "locked" | "unpublished" | "unknown";
export const statusLabels: Record<NodeStatus, string> = {
  current: "Up next", available: "Available", completed: "Completed", verified: "Passed by assessment",
  "in-progress": "In progress", reinforce: "Needs reinforcement", locked: "Locked", unpublished: "Preview only", unknown: "Progress unavailable",
};

export type NodeState = { status: NodeStatus; done: boolean; eligible: boolean; requirements: string[] };

export function nodeState(node: Node, unit: Unit, course: CourseRoadmap, progress?: CourseProgress): NodeState {
  const passed = (id: string) => progress?.lessons[id] === "completed" || progress?.lessons[id] === "skipped_by_assessment";
  const chapterIndex = course.chapters.indexOf(unit.chapter);
  const previous = course.chapters[chapterIndex - 1];
  const lessonStatus = progress?.lessons[node.id];
  const publishedOnly = course.preview && !course.playablePreview;
  const done = node.kind === "final" ? !!progress?.finalPassed : node.lesson ? passed(node.id)
    : !!(course.playablePreview && course.id !== "n5-speaking-preview" ? progress?.previewMilestones : progress?.chapters)?.includes(unit.chapter.id);
  const requiredLessons = node.lesson?.requires ?? (node.kind === "checkpoint" && (!course.playablePreview || course.id === "n5-speaking-preview") ? unit.chapter.lessons.map(lesson => lesson.id) : []);
  const allLessons = course.chapters.flatMap(chapter => chapter.lessons);
  const requirements = node.kind === "final"
    ? course.chapters.filter(chapter => !progress?.chapters.includes(chapter.id)).map(chapter => chapter.checkpointTitle ?? chapter.title + " checkpoint")
    : [
      ...(previous && !progress?.chapters.includes(previous.id) && !(node.kind === "checkpoint" && unit.chapter.placement)
        ? [previous.checkpointTitle ?? previous.title + " checkpoint"] : []),
      ...requiredLessons.filter(id => !passed(id)).map(id => allLessons.find(lesson => lesson.id === id)?.title ?? id),
    ];
  const active = progress?.active?.target === node.id;
  const eligible = !!active || (!!progress && requirements.length === 0);
  let status: NodeStatus = "available";
  if (active) status = "in-progress";
  else if (publishedOnly) status = "unpublished";
  else if (!progress) status = "unknown";
  else if (lessonStatus === "skipped_by_assessment") status = "verified";
  else if (done) status = "completed";
  else if (!eligible) status = "locked";
  else if (lessonStatus === "needs_reinforcement") status = "reinforce";
  else if (progress?.next === node.id) status = "current";
  return { status, done: done && !publishedOnly, eligible: eligible && (!publishedOnly || !!active), requirements };
}

export const nodeKinds: Record<Node["kind"], string> = {
  writing: "Writing systems", vocabulary: "Vocabulary", kanji: "Kanji", grammar: "Grammar",
  reading: "Reading", listening: "Listening", application: "Application", checkpoint: "Assessment",
  challenge: "Assessment challenge", final: "Final assessment",
};
