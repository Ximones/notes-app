<script setup>
import { computed } from 'vue';
import { renderMarkdown } from '../utils/markdown';

const props = defineProps({
  note: {
    type: Object,
    required: true,
  },
  isEditing: {
    type: Boolean,
    default: false,
  },
  viewMode: {
    type: String,
    default: 'grid',
  },
});

const emit = defineEmits(['edit', 'delete']);

const formattedTimestamp = computed(() => {
  const ts = props.note.updated_at;
  if (!ts) return '';
  const iso = ts.includes('T') ? ts : `${ts.replace(' ', 'T')}Z`;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? ts : date.toLocaleString();
});

const renderedContent = computed(() => renderMarkdown(props.note.content));

const cardLayoutClasses = computed(() =>
  props.viewMode === 'list'
    ? 'p-5 sm:p-6 min-h-[124px] gap-4'
    : 'p-6 min-h-[172px] gap-4'
);
</script>

<template>
  <article
    :class="[
      'flex flex-col justify-between',
      cardLayoutClasses,
      isEditing ? 'neu-inset' : 'neu-raised neu-card-interactive',
    ]"
  >
    <div class="space-y-2 min-w-0">
      <div class="flex items-start justify-between gap-3">
        <h3 class="font-editorial text-lg font-semibold leading-snug text-[var(--text-primary)] break-words">
          {{ note.title }}
        </h3>
        <span
          v-if="isEditing"
          class="text-xs font-medium px-2.5 py-0.5 rounded-full shrink-0 tracking-wide"
          style="background-color: var(--accent-soft); color: var(--accent);"
        >
          Editing
        </span>
      </div>
      <div
        class="markdown-body markdown-card-preview markdown-clamp-4 text-sm break-words"
        v-html="renderedContent"
      ></div>
    </div>

    <div class="pt-3.5 border-t border-dashed border-[var(--grid-line)] flex justify-between items-center gap-3">
      <time class="timestamp-editorial text-xs text-[var(--text-muted)] truncate">
        {{ formattedTimestamp }}
      </time>
      <div class="flex items-center gap-2 shrink-0">
        <button
          type="button"
          @click="emit('edit', note)"
          class="neu-btn px-3 py-1 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
        >
          Edit
        </button>
        <button
          type="button"
          @click="emit('delete', note)"
          class="neu-btn neu-btn-danger px-3 py-1 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
        >
          Delete
        </button>
      </div>
    </div>
  </article>
</template>
