<script setup>
import { ref, computed, onMounted, nextTick } from 'vue';
import { getNotes, createNote, updateNote, deleteNote } from './services/api';
import NoteForm from './components/NoteForm.vue';
import NoteCard from './components/NoteCard.vue';
import ConfirmDialog from './components/ConfirmDialog.vue';

const notes = ref([]);
const searchQuery = ref('');
const editingNote = ref(null);
const notePendingDelete = ref(null);
const isLoading = ref(false);
const isSubmitting = ref(false);
const isDeleting = ref(false);
const error = ref('');
const noteFormRef = ref(null);
const isDark = ref(document.documentElement.dataset.theme === 'dark');

const VALID_VIEWS = ['grid', 'list'];
const savedView = localStorage.getItem('notes-view');
const viewMode = ref(VALID_VIEWS.includes(savedView) ? savedView : 'grid');

const notesGridClass = computed(() =>
  viewMode.value === 'list' ? 'grid-cols-1 gap-4' : 'grid-cols-1 sm:grid-cols-2 gap-6'
);

function setViewMode(mode) {
  viewMode.value = mode;
  localStorage.setItem('notes-view', mode);
}

function toggleTheme() {
  isDark.value = !isDark.value;
  const theme = isDark.value ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('notes-theme', theme);
}

const filteredNotes = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return notes.value;
  return notes.value.filter(
    ({ title, content }) =>
      title.toLowerCase().includes(q) || content.toLowerCase().includes(q)
  );
});

async function loadNotes() {
  isLoading.value = true;
  try {
    error.value = '';
    notes.value = await getNotes();
  } catch (err) {
    error.value = err.message;
  } finally {
    isLoading.value = false;
  }
}

async function handleFormSubmit(payload) {
  isSubmitting.value = true;
  try {
    error.value = '';
    if (editingNote.value) {
      await updateNote(editingNote.value.id, payload);
      editingNote.value = null;
    } else {
      await createNote(payload);
      noteFormRef.value?.reset();
    }
    await loadNotes();
  } catch (err) {
    error.value = err.message;
  } finally {
    isSubmitting.value = false;
  }
}

async function startEditing(note) {
  error.value = '';
  editingNote.value = { ...note };
  await nextTick();
  noteFormRef.value?.focusTitle();
}

function cancelEditing() {
  editingNote.value = null;
  error.value = '';
}

function requestDelete(note) {
  error.value = '';
  notePendingDelete.value = note;
}

function cancelDelete() {
  notePendingDelete.value = null;
}

async function confirmDelete() {
  if (!notePendingDelete.value || isDeleting.value) return;
  const { id } = notePendingDelete.value;
  isDeleting.value = true;
  try {
    error.value = '';
    await deleteNote(id);
    if (editingNote.value?.id === id) editingNote.value = null;
    notePendingDelete.value = null;
    await loadNotes();
  } catch (err) {
    error.value = err.message;
    notePendingDelete.value = null;
  } finally {
    isDeleting.value = false;
  }
}

onMounted(loadNotes);
</script>

<template>
  <div class="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] px-5 py-8 sm:px-8 sm:py-12 transition-colors duration-[250ms] ease-out">
    <div class="max-w-6xl mx-auto">
      <!-- Editorial Stationery Header -->
      <header class="mb-10 sm:mb-12 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
        <div class="space-y-1.5">
          <div class="flex items-center gap-3">
            <span
              aria-hidden="true"
              class="inline-block w-2.5 h-2.5 rounded-xs bg-[var(--accent)] shrink-0"
            ></span>
            <h1 class="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]">
              Notes Manager
            </h1>
          </div>
          <p class="font-editorial text-sm text-[var(--text-muted)] pl-5.5 tracking-wide">
            {{ notes.length }} {{ notes.length === 1 ? 'entry' : 'entries' }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div class="relative flex-1 min-w-[180px] sm:w-64">
            <svg
              aria-hidden="true"
              class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Search notes..."
              class="neu-input w-full pl-10 pr-4 py-2.5 text-sm"
            />
          </div>

          <!-- Grid / List View Switcher -->
          <div class="flex items-center gap-1.5" role="group" aria-label="Notes layout view">
            <button
              type="button"
              :aria-pressed="viewMode === 'grid'"
              aria-label="Grid view"
              title="Grid view (2 columns)"
              @click="setViewMode('grid')"
              :class="[
                'p-2.5 cursor-pointer flex items-center justify-center',
                viewMode === 'grid'
                  ? 'neu-toggle-pressed text-[var(--accent)]'
                  : 'neu-btn text-[var(--text-muted)]',
              ]"
            >
              <svg aria-hidden="true" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
            </button>
            <button
              type="button"
              :aria-pressed="viewMode === 'list'"
              aria-label="List view"
              title="List view (1 column)"
              @click="setViewMode('list')"
              :class="[
                'p-2.5 cursor-pointer flex items-center justify-center',
                viewMode === 'list'
                  ? 'neu-toggle-pressed text-[var(--accent)]'
                  : 'neu-btn text-[var(--text-muted)]',
              ]"
            >
              <svg aria-hidden="true" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            :aria-pressed="isDark"
            :aria-label="isDark ? 'Switch to light mode (Tomoe Cream)' : 'Switch to dark mode (Midnight Sumi)'"
            :title="isDark ? 'Switch to Tomoe Cream' : 'Switch to Midnight Sumi'"
            @click="toggleTheme"
            :class="[
              'shrink-0 p-2.5 cursor-pointer flex items-center justify-center',
              isDark ? 'neu-toggle-pressed text-[var(--accent)]' : 'neu-btn text-[var(--text-muted)]',
            ]"
          >
            <!-- Sun icon when dark (click for light) -->
            <svg
              v-if="isDark"
              aria-hidden="true"
              class="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
            </svg>
            <!-- Moon icon when light (click for dark) -->
            <svg
              v-else
              aria-hidden="true"
              class="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>
        </div>
      </header>

      <!-- Recessed Error Banner -->
      <div
        v-if="error"
        role="alert"
        class="neu-inset mb-8 px-5 py-3.5 text-sm flex items-center justify-between gap-4"
        style="background-color: var(--accent-soft); color: var(--accent);"
      >
        <span class="font-medium">{{ error }}</span>
        <button
          type="button"
          @click="loadNotes"
          class="neu-btn px-3.5 py-1.5 text-xs font-medium shrink-0 cursor-pointer text-[var(--accent)]"
        >
          Retry
        </button>
      </div>

      <!-- Planner Workspace Shell: Flat Paper Editor Canvas + Raised Note Cards -->
      <main class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <section class="lg:col-span-5 lg:sticky lg:top-8">
          <NoteForm
            ref="noteFormRef"
            :editing-note="editingNote"
            :is-submitting="isSubmitting"
            @submit="handleFormSubmit"
            @cancel="cancelEditing"
            @validation-error="(msg) => (error = msg)"
          />
        </section>

        <section :class="['lg:col-span-7 grid content-start', notesGridClass]">
          <p
            v-if="isLoading"
            class="col-span-full text-center font-editorial text-base text-[var(--text-muted)] py-16"
          >
            Loading notes...
          </p>

          <template v-else>
            <NoteCard
              v-for="note in filteredNotes"
              :key="note.id"
              :note="note"
              :is-editing="editingNote?.id === note.id"
              :view-mode="viewMode"
              @edit="startEditing"
              @delete="requestDelete"
            />

            <div
              v-if="notes.length === 0"
              class="col-span-full paper-grid rounded-xl py-16 px-6 text-center"
            >
              <p class="font-editorial text-lg text-[var(--text-primary)] mb-1">
                A fresh sheet awaits
              </p>
              <p class="text-sm text-[var(--text-muted)]">
                No notes yet. Create your first one on the left!
              </p>
            </div>
            <div
              v-else-if="filteredNotes.length === 0"
              class="col-span-full neu-inset py-14 px-6 text-center"
            >
              <p class="font-editorial text-base text-[var(--text-muted)]">
                No notes match "{{ searchQuery.trim() }}".
              </p>
            </div>
          </template>
        </section>
      </main>
    </div>

    <ConfirmDialog
      :open="Boolean(notePendingDelete)"
      title="Delete Note"
      :item-name="notePendingDelete?.title ?? ''"
      :is-pending="isDeleting"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />
  </div>
</template>
