<script setup>
import { ref, computed, watch, nextTick } from 'vue';
import { renderMarkdown, toggleChecklistItem } from '../utils/markdown';

const props = defineProps({
  editingNote: {
    type: Object,
    default: null,
  },
  isSubmitting: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['submit', 'cancel', 'validation-error']);

const title = ref('');
const content = ref('');
const editorMode = ref('write');
const titleInputRef = ref(null);
const textareaRef = ref(null);

const renderedPreview = computed(() =>
  renderMarkdown(content.value, { interactiveChecklists: true })
);

watch(
  () => props.editingNote,
  (note) => {
    editorMode.value = 'write';
    if (note) {
      title.value = note.title;
      content.value = note.content;
    } else {
      title.value = '';
      content.value = '';
    }
  },
  { immediate: true }
);

async function applyFormat(type) {
  if (editorMode.value !== 'write') {
    editorMode.value = 'write';
    await nextTick();
  }

  const el = textareaRef.value;
  if (!el) return;

  const start = el.selectionStart ?? content.value.length;
  const end = el.selectionEnd ?? content.value.length;
  const selected = content.value.slice(start, end);
  const before = content.value.slice(0, start);
  const after = content.value.slice(end);
  const needsLeadingNewline = before.length > 0 && !before.endsWith('\n') ? '\n' : '';

  let inserted = '';
  let selectStart = start;
  let selectEnd = start;

  switch (type) {
    case 'heading': {
      const text = selected || 'Heading';
      inserted = `${needsLeadingNewline}## ${text}`;
      selectStart = start + needsLeadingNewline.length + 3;
      selectEnd = selectStart + text.length;
      break;
    }
    case 'bold': {
      const text = selected || 'bold text';
      inserted = `**${text}**`;
      selectStart = start + 2;
      selectEnd = selectStart + text.length;
      break;
    }
    case 'italic': {
      const text = selected || 'italic text';
      inserted = `*${text}*`;
      selectStart = start + 1;
      selectEnd = selectStart + text.length;
      break;
    }
    case 'code': {
      const text = selected || 'code here';
      const trailingNewline = after.length > 0 && !after.startsWith('\n') ? '\n' : '';
      inserted = `${needsLeadingNewline}\`\`\`\n${text}\n\`\`\`${trailingNewline}`;
      selectStart = start + needsLeadingNewline.length + 4;
      selectEnd = selectStart + text.length;
      break;
    }
    case 'checklist': {
      if (selected) {
        const lines = selected
          .split('\n')
          .map((line) => (line.trim().startsWith('- [') ? line : `- [ ] ${line}`))
          .join('\n');
        inserted = `${needsLeadingNewline}${lines}`;
        selectStart = start + needsLeadingNewline.length;
        selectEnd = selectStart + lines.length;
      } else {
        const text = 'Task item';
        inserted = `${needsLeadingNewline}- [ ] ${text}`;
        selectStart = start + needsLeadingNewline.length + 6;
        selectEnd = selectStart + text.length;
      }
      break;
    }
    case 'link': {
      const label = selected || 'link text';
      const url = 'https://example.com';
      inserted = `[${label}](${url})`;
      selectStart = start + label.length + 3;
      selectEnd = selectStart + url.length;
      break;
    }
    default:
      return;
  }

  content.value = `${before}${inserted}${after}`;
  await nextTick();
  el.focus();
  el.setSelectionRange(selectStart, selectEnd);
}

function handleEditorKeydown(event) {
  if (!(event.ctrlKey || event.metaKey)) return;
  const key = event.key.toLowerCase();
  if (key === 'b') {
    event.preventDefault();
    applyFormat('bold');
  } else if (key === 'i') {
    event.preventDefault();
    applyFormat('italic');
  }
}

function handlePreviewClick(event) {
  const target = event.target;
  if (target instanceof HTMLInputElement && target.type === 'checkbox') {
    const idx = Number(target.dataset.taskIndex);
    if (Number.isInteger(idx) && idx >= 0) {
      content.value = toggleChecklistItem(content.value, idx);
    }
  }
}

function handleSubmit() {
  if (props.isSubmitting) return;

  const trimmedTitle = title.value.trim();
  const trimmedContent = content.value.trim();

  if (!trimmedTitle || !trimmedContent) {
    emit('validation-error', 'Title and content are required');
    return;
  }

  emit('submit', { title: trimmedTitle, content: trimmedContent });
}

function reset() {
  title.value = '';
  content.value = '';
  editorMode.value = 'write';
}

function focusTitle() {
  titleInputRef.value?.focus();
  titleInputRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

defineExpose({ reset, focusTitle });
</script>

<template>
  <form
    @submit.prevent="handleSubmit"
    class="stationery-pad h-fit space-y-4"
  >
    <div class="px-3.5 flex items-center justify-between gap-3">
      <h2 class="font-editorial text-xl font-semibold tracking-tight text-[var(--text-primary)]">
        {{ editingNote ? 'Edit Note' : 'New Note' }}
      </h2>
      <span class="font-editorial text-xs tracking-wider uppercase text-[var(--text-muted)] flex items-center gap-2">
        <span
          v-if="editingNote"
          aria-hidden="true"
          class="inline-block w-1.5 h-1.5 rounded-full bg-[var(--accent)]"
        ></span>
        {{ editingNote ? 'Revision' : 'Draft' }}
      </span>
    </div>

    <div class="space-y-3.5">
      <input
        ref="titleInputRef"
        v-model="title"
        type="text"
        placeholder="Note title"
        required
        class="neu-input font-editorial w-full px-3.5 py-2.5 text-base font-medium"
      />

      <!-- Quiet Markdown Toolbar + Segmented Write/Preview Pill -->
      <div class="px-1.5 flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Markdown formatting">
          <button
            type="button"
            title="Heading (##)"
            aria-label="Insert heading"
            @click="applyFormat('heading')"
            class="toolbar-icon-btn w-7 h-7 text-xs font-editorial font-bold flex items-center justify-center cursor-pointer"
          >
            H
          </button>
          <button
            type="button"
            title="Bold (Ctrl+B)"
            aria-label="Bold"
            @click="applyFormat('bold')"
            class="toolbar-icon-btn w-7 h-7 text-xs font-bold flex items-center justify-center cursor-pointer"
          >
            B
          </button>
          <button
            type="button"
            title="Italic (Ctrl+I)"
            aria-label="Italic"
            @click="applyFormat('italic')"
            class="toolbar-icon-btn w-7 h-7 text-xs italic font-editorial flex items-center justify-center cursor-pointer"
          >
            I
          </button>
          <button
            type="button"
            title="Code block"
            aria-label="Insert code block"
            @click="applyFormat('code')"
            class="toolbar-icon-btn w-7 h-7 text-[11px] font-mono flex items-center justify-center cursor-pointer"
          >
            &lt;/&gt;
          </button>
          <button
            type="button"
            title="Checklist"
            aria-label="Insert checklist"
            @click="applyFormat('checklist')"
            class="toolbar-icon-btn w-7 h-7 flex items-center justify-center cursor-pointer"
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="6" height="6" rx="1" />
              <path d="m4.5 8 1.5 1.5L8 7" />
              <path d="M13 8h8M13 16h8" />
              <rect x="3" y="13" width="6" height="6" rx="1" />
            </svg>
          </button>
          <button
            type="button"
            title="Link"
            aria-label="Insert link"
            @click="applyFormat('link')"
            class="toolbar-icon-btn w-7 h-7 flex items-center justify-center cursor-pointer"
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
          </button>
        </div>

        <div class="segmented-control inline-flex items-center gap-0.5" role="tablist" aria-label="Editor view">
          <button
            type="button"
            role="tab"
            :aria-selected="editorMode === 'write'"
            @click="editorMode = 'write'"
            :class="[
              'px-3 py-1 text-[11px] font-medium tracking-wide cursor-pointer',
              editorMode === 'write' ? 'segmented-tab-active' : 'segmented-tab',
            ]"
          >
            Write
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="editorMode === 'preview'"
            @click="editorMode = 'preview'"
            :class="[
              'px-3 py-1 text-[11px] font-medium tracking-wide cursor-pointer',
              editorMode === 'preview' ? 'segmented-tab-active' : 'segmented-tab',
            ]"
          >
            Preview
          </button>
        </div>
      </div>

      <!-- Inlaid Graph Paper Writing Area: Write or Live Markdown Preview -->
      <textarea
        v-show="editorMode === 'write'"
        ref="textareaRef"
        v-model="content"
        rows="9"
        placeholder="Write your note here..."
        @keydown="handleEditorKeydown"
        class="paper-grid paper-sheet paper-textarea w-full px-3.5 py-3 text-sm"
      ></textarea>

      <div
        v-show="editorMode === 'preview'"
        @click="handlePreviewClick"
        class="paper-grid paper-sheet min-h-[222px] max-h-[340px] overflow-y-auto px-3.5 py-3 text-sm"
      >
        <div
          v-if="content.trim()"
          class="markdown-body"
          v-html="renderedPreview"
        ></div>
        <p v-else class="text-[var(--text-muted)] italic">
          Nothing to preview yet. Switch to Write to start drafting.
        </p>
      </div>
    </div>

    <div class="flex items-center gap-3 pt-1">
      <button
        type="submit"
        :disabled="isSubmitting"
        class="neu-btn-accent flex-1 py-2.5 px-5 text-sm font-medium tracking-wide disabled:opacity-50 cursor-pointer"
      >
        {{ isSubmitting ? (editingNote ? 'Updating...' : 'Creating...') : (editingNote ? 'Update' : 'Create') }}
      </button>
      <button
        v-if="editingNote"
        type="button"
        :disabled="isSubmitting"
        @click="emit('cancel')"
        class="neu-btn px-4 py-2.5 text-sm font-medium text-[var(--text-muted)] disabled:opacity-50 cursor-pointer"
      >
        Cancel
      </button>
    </div>
  </form>
</template>
