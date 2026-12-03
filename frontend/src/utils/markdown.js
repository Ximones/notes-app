import { Marked } from 'marked';
import DOMPurify from 'dompurify';

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A' && node.hasAttribute('href')) {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

/**
 * Render Markdown text to sanitized HTML with support for headings,
 * bold/italic, code blocks, checklists, and safe links.
 */
export function renderMarkdown(source = '', { interactiveChecklists = false } = {}) {
  if (!source) return '';

  let taskIndex = 0;

  const marked = new Marked({
    gfm: true,
    breaks: true,
    renderer: {
      checkbox({ checked }) {
        const idx = taskIndex++;
        const checkedAttr = checked ? ' checked' : '';
        if (interactiveChecklists) {
          return `<input type="checkbox" class="md-checkbox" data-task-index="${idx}"${checkedAttr} />`;
        }
        return `<input type="checkbox" class="md-checkbox" disabled${checkedAttr} />`;
      },
    },
  });

  const rawHtml = marked.parse(source);

  return DOMPurify.sanitize(rawHtml, {
    ADD_TAGS: ['input'],
    ADD_ATTR: ['type', 'target', 'rel', 'data-task-index', 'disabled', 'checked'],
  });
}

/**
 * Toggle the Nth GFM checklist item (`- [ ]` <-> `- [x]`) in raw Markdown.
 */
export function toggleChecklistItem(source = '', targetIndex) {
  let currentIndex = 0;
  return source.replace(
    /^(\s*(?:[-*+]|\d+\.)\s+\[)([ xX])(\])/gm,
    (match, prefix, state, suffix) => {
      if (currentIndex++ !== targetIndex) return match;
      const nextState = state.toLowerCase() === 'x' ? ' ' : 'x';
      return `${prefix}${nextState}${suffix}`;
    }
  );
}
