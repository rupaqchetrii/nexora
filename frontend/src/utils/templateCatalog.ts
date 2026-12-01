import type { NoteTemplate } from '../types/workspace';

const now = '2026-01-01T00:00:00.000Z';

function doc(content: Record<string, any>[]) {
  return { type: 'doc', content };
}

function h(level: number, text: string) {
  return { type: 'heading', attrs: { level }, content: [{ type: 'text', text }] };
}

function p(text: string) {
  return { type: 'paragraph', content: text ? [{ type: 'text', text }] : [] };
}

function bullets(items: string[]) {
  return {
    type: 'bulletList',
    content: items.map((text) => ({
      type: 'listItem',
      content: [p(text)],
    })),
  };
}

function tasks(items: string[]) {
  return {
    type: 'taskList',
    content: items.map((text) => ({
      type: 'taskItem',
      attrs: { checked: false },
      content: [p(text)],
    })),
  };
}

export const SYSTEM_TEMPLATES: NoteTemplate[] = [
  {
    id: 'tpl-lecture-notes',
    user_id: null,
    name: 'Lecture Notes',
    category: 'Study',
    description: 'Topic title, date, learning objectives, main notes, and summary.',
    page_type: 'document',
    is_system: true,
    created_at: now,
    settings_json: { background: 'lined', pageSize: 'A4' },
    content_json: doc([
      h(1, 'Lecture Topic'),
      p('Course:   |   Date:   |   Instructor: '),
      h(2, 'Objectives'),
      bullets(['Key concept 1', 'Key concept 2']),
      h(2, 'Main Notes'),
      p('Write detailed lecture notes here...'),
      h(2, 'Summary'),
      p('Key takeaway in 2-3 sentences.'),
    ]),
  },
  {
    id: 'tpl-cornell-notes',
    user_id: null,
    name: 'Cornell Notes',
    category: 'Study',
    description: 'Cue column, structured notes table, and bottom summary section.',
    page_type: 'document',
    is_system: true,
    created_at: now,
    settings_json: { background: 'blank', pageSize: 'A4' },
    content_json: doc([
      h(1, 'Cornell Notes — Topic'),
      {
        type: 'table',
        content: [
          {
            type: 'tableRow',
            content: [
              { type: 'tableHeader', content: [p('Cues / Questions')] },
              { type: 'tableHeader', content: [p('Detailed Notes')] },
            ],
          },
          {
            type: 'tableRow',
            content: [
              { type: 'tableCell', content: [p('Key term or question')] },
              { type: 'tableCell', content: [p('Explanation, examples, and diagrams')] },
            ],
          },
        ],
      },
      h(2, 'Summary'),
      p('Synthesize the main ideas in your own words.'),
    ]),
  },
  {
    id: 'tpl-assignment',
    user_id: null,
    name: 'Assignment',
    category: 'Academic',
    description: 'Clean submission layout with student metadata, sections, and references.',
    page_type: 'document',
    is_system: true,
    created_at: now,
    settings_json: { background: 'blank', pageSize: 'A4' },
    content_json: doc([
      h(1, 'Assignment Title'),
      p('Student Name:   |   Roll / ID:   |   Course: '),
      h(2, '1. Introduction'),
      p('State the problem and scope.'),
      h(2, '2. Analysis & Solution'),
      p('Present your work clearly.'),
      h(2, '3. References'),
      bullets(['Reference 1']),
    ]),
  },
  {
    id: 'tpl-lab-practical',
    user_id: null,
    name: 'Lab / Practical',
    category: 'Science',
    description: 'Aim, apparatus, procedure, observations, result, and precautions.',
    page_type: 'document',
    is_system: true,
    created_at: now,
    settings_json: { background: 'grid', pageSize: 'A4' },
    content_json: doc([
      h(1, 'Experiment Title'),
      h(2, 'Aim'),
      p('Objective of the experiment.'),
      h(2, 'Apparatus & Materials'),
      bullets(['Item 1', 'Item 2']),
      h(2, 'Procedure'),
      p('Step-by-step method.'),
      h(2, 'Observations & Result'),
      p('Measurements, calculations, and final outcome.'),
      h(2, 'Precautions'),
      bullets(['Precaution 1']),
    ]),
  },
  {
    id: 'tpl-chapter-summary',
    user_id: null,
    name: 'Chapter Summary',
    category: 'Study',
    description: 'Overview, key concepts, definitions, and worked examples.',
    page_type: 'document',
    is_system: true,
    created_at: now,
    settings_json: { background: 'lined', pageSize: 'A4' },
    content_json: doc([
      h(1, 'Chapter Summary'),
      h(2, 'Overview'),
      p('What this chapter covers.'),
      h(2, 'Key Definitions'),
      bullets(['Term — Definition']),
      h(2, 'Worked Examples'),
      p('Example 1: '),
    ]),
  },
  {
    id: 'tpl-revision-sheet',
    user_id: null,
    name: 'Revision Sheet',
    category: 'Exam',
    description: 'High-yield points, formulas, common mistakes, and quick recall.',
    page_type: 'document',
    is_system: true,
    created_at: now,
    settings_json: { background: 'dotted', pageSize: 'A4' },
    content_json: doc([
      h(1, 'Revision Sheet'),
      h(2, 'Must-Know Points'),
      bullets(['Point 1', 'Point 2']),
      h(2, 'Common Mistakes to Avoid'),
      bullets(['Mistake 1']),
      h(2, 'Quick Recall Checklist'),
      tasks(['Can explain core theorem', 'Solved 5 practice problems']),
    ]),
  },
  {
    id: 'tpl-formula-sheet',
    user_id: null,
    name: 'Formula Sheet',
    category: 'Science',
    description: 'Formula blocks, variable definitions, units, and examples.',
    page_type: 'document',
    is_system: true,
    created_at: now,
    settings_json: { background: 'grid', pageSize: 'A4' },
    content_json: doc([
      h(1, 'Formula Sheet'),
      { type: 'mathBlock', attrs: { latex: 'E = mc^2' } },
      h(2, 'Variables & Units'),
      bullets(['E — Energy (Joules)', 'm — Mass (kg)', 'c — Speed of light (m/s)']),
    ]),
  },
  {
    id: 'tpl-exam-prep',
    user_id: null,
    name: 'Exam Preparation',
    category: 'Exam',
    description: 'Topics, priority, practice area, and final exam checklist.',
    page_type: 'document',
    is_system: true,
    created_at: now,
    settings_json: { background: 'blank', pageSize: 'A4' },
    content_json: doc([
      h(1, 'Exam Preparation Plan'),
      h(2, 'Syllabus Checklist'),
      tasks(['Unit 1 — High priority', 'Unit 2 — Medium priority', 'Past paper practice']),
      h(2, 'Weak Areas to Revisit'),
      bullets(['Topic A']),
    ]),
  },
  {
    id: 'tpl-daily-planner',
    user_id: null,
    name: 'Daily Study Planner',
    category: 'Planning',
    description: 'Daily tasks, focused time blocks, and end-of-day reflection.',
    page_type: 'document',
    is_system: true,
    created_at: now,
    settings_json: { background: 'dotted', pageSize: 'A4' },
    content_json: doc([
      h(1, 'Daily Study Planner'),
      h(2, 'Top 3 Priorities'),
      tasks(['Priority 1', 'Priority 2', 'Priority 3']),
      h(2, 'Time Blocks'),
      bullets(['09:00 – 10:30: Deep study', '11:00 – 12:00: Problem sets']),
      h(2, 'Reflection'),
      p('What went well today?'),
    ]),
  },
  {
    id: 'tpl-project-notes',
    user_id: null,
    name: 'Project Notes',
    category: 'Academic',
    description: 'Objective, key decisions, tasks, references, and progress log.',
    page_type: 'document',
    is_system: true,
    created_at: now,
    settings_json: { background: 'blank', pageSize: 'A4' },
    content_json: doc([
      h(1, 'Project Notes'),
      h(2, 'Objective'),
      p('Define the project goal and deliverables.'),
      h(2, 'Action Items'),
      tasks(['Research background', 'Draft architecture', 'Build prototype']),
      h(2, 'Progress Log'),
      p('Date — Milestone notes.'),
    ]),
  },
];
