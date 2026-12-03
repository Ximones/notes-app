<script setup>
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue';

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: 'Confirm Action',
  },
  itemName: {
    type: String,
    default: '',
  },
  confirmLabel: {
    type: String,
    default: 'Delete',
  },
  pendingLabel: {
    type: String,
    default: 'Deleting...',
  },
  isPending: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['confirm', 'cancel']);
const cancelBtnRef = ref(null);

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      await nextTick();
      cancelBtnRef.value?.focus();
    }
  }
);

function handleCancel() {
  if (!props.isPending) emit('cancel');
}

function handleKeydown(event) {
  if (event.key === 'Escape' && props.open) {
    handleCancel();
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown));
onUnmounted(() => window.removeEventListener('keydown', handleKeydown));
</script>

<template>
  <div
    v-if="open"
    role="dialog"
    aria-modal="true"
    aria-labelledby="confirm-dialog-title"
    class="fixed inset-0 flex items-center justify-center p-5 z-50 backdrop-blur-[2px]"
    style="background-color: var(--overlay-scrim);"
    @click.self="handleCancel"
  >
    <div class="neu-raised max-w-md w-full p-7 space-y-5">
      <div class="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          class="inline-block w-2 h-2 rounded-full bg-[var(--accent)]"
        ></span>
        <h2
          id="confirm-dialog-title"
          class="font-editorial text-xl font-semibold text-[var(--text-primary)]"
        >
          {{ title }}
        </h2>
      </div>
      <p class="font-body text-sm text-[var(--text-muted)] break-words">
        Are you sure you want to delete
        <span class="font-editorial font-medium text-[var(--text-primary)]">"{{ itemName }}"</span>?
        This action cannot be undone.
      </p>
      <div class="flex justify-end gap-3 pt-1">
        <button
          ref="cancelBtnRef"
          type="button"
          :disabled="isPending"
          @click="handleCancel"
          class="neu-btn px-4 py-2 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          :disabled="isPending"
          @click="emit('confirm')"
          class="neu-btn-accent px-5 py-2 text-sm font-medium disabled:opacity-50 cursor-pointer"
        >
          {{ isPending ? pendingLabel : confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>
