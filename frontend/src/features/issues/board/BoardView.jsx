import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SectionErrorBoundary } from '../../../components/errors/SectionErrorBoundary';
import { ISSUE_STATUSES, findOption } from '../../../utils/constants';
import { BoardColumn } from './BoardColumn';
import { IssueCardOverlay } from './IssueCard';
import { useMoveIssue } from './useBoard';

export const boardGridClass =
  '-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0';

const statusLabel = (status) => findOption(ISSUE_STATUSES, status).label;

/** Pointer: the column under the pointer. Keyboard (no pointer): the column the card overlaps most. */
const detectColumn = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : rectIntersection(args);
};

/** Keyboard dragging: Left/Right arrows jump to the previous/next column. */
const jumpToColumn = (event, { context, currentCoordinates }) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.code];
  if (['ArrowUp', 'ArrowDown'].includes(event.code)) {
    event.preventDefault();
    return currentCoordinates;
  }
  if (!step) {
    return undefined;
  }
  event.preventDefault();

  const { collisionRect, droppableRects } = context;
  const columns = [...droppableRects.values()].sort((a, b) => a.left - b.left);
  if (!collisionRect || columns.length === 0) {
    return currentCoordinates;
  }
  const centerX = collisionRect.left + collisionRect.width / 2;
  const distance = (rect) => Math.abs(rect.left + rect.width / 2 - centerX);
  const current = columns.reduce(
    (best, rect, i) => (distance(rect) < distance(columns[best]) ? i : best),
    0,
  );
  const target = columns[current + step];
  if (!target) {
    return currentCoordinates;
  }
  return {
    x: target.left + (target.width - collisionRect.width) / 2,
    y: currentCoordinates.y,
  };
};

const announcements = {
  onDragStart: ({ active }) => `Picked up ${active.data.current?.issue.key}.`,
  onDragOver: ({ active, over }) =>
    over
      ? `${active.data.current?.issue.key} is over ${statusLabel(over.id)}.`
      : `${active.data.current?.issue.key} is not over a column.`,
  onDragEnd: ({ active, over }) =>
    over
      ? `${active.data.current?.issue.key} dropped in ${statusLabel(over.id)}.`
      : `${active.data.current?.issue.key} dropped.`,
  onDragCancel: ({ active }) => `Moving ${active.data.current?.issue.key} was cancelled.`,
};

const screenReaderInstructions = {
  draggable:
    'Press Enter to open the issue. Press Space to pick it up, the Left and Right arrow keys to choose a column, Space again to drop it, or Escape to cancel.',
};

/** The 4 columns with drag and drop between them. */
export function BoardView({ projectId, filters, board, boardUpdatedAt, onOpen }) {
  const [activeIssue, setActiveIssue] = useState(null);
  const moveIssue = useMoveIssue(projectId, filters);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    // Long press on phones, so a normal swipe still scrolls the board.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: jumpToColumn,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] },
    }),
  );

  const handleDragStart = ({ active }) => setActiveIssue(active.data.current?.issue ?? null);

  const handleDragEnd = ({ active, over }) => {
    setActiveIssue(null);
    const from = active.data.current?.status;
    const to = over?.id;
    if (!to || !from || from === to) {
      return;
    }
    moveIssue.mutate({ issue: active.data.current.issue, from, to });
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={detectColumn}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveIssue(null)}
      accessibility={{ announcements, screenReaderInstructions }}
    >
      <div className={boardGridClass}>
        {ISSUE_STATUSES.map((status) => (
          <SectionErrorBoundary
            key={status.value}
            title={`Could not show ${status.label}`}
            className="w-[85%] shrink-0 md:w-[calc(50%-0.5rem)] lg:w-auto"
          >
            <BoardColumn
              projectId={projectId}
              status={status}
              filters={filters}
              seed={board?.columns.find((column) => column.status === status.value)}
              seedUpdatedAt={boardUpdatedAt}
              onOpen={onOpen}
            />
          </SectionErrorBoundary>
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {activeIssue ? <IssueCardOverlay issue={activeIssue} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
