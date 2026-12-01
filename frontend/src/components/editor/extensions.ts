import { mergeAttributes, Node } from '@tiptap/react';
import katex from 'katex';

declare module '@tiptap/react' {
  interface Commands<ReturnType> {
    callout: {
      toggleCallout: () => ReturnType;
    };
    mathBlock: {
      insertMathBlock: (latex: string) => ReturnType;
    };
  }
}

export const CalloutExtension = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,

  parseHTML() {
    return [{ tag: 'div[data-type="callout"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'callout',
        class:
          'my-3 rounded-panel border border-accent/30 bg-accent/5 px-4 py-3 text-text-primary',
      }),
      0,
    ];
  },

  addCommands() {
    return {
      toggleCallout:
        () =>
        ({ commands }) => {
          return commands.toggleWrap(this.name);
        },
    };
  },
});

export const MathBlockExtension = Node.create({
  name: 'mathBlock',
  group: 'block',
  atom: true,

  addAttributes() {
    return {
      latex: {
        default: 'E = mc^2',
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="math-block"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'math-block',
        'data-latex': node.attrs.latex,
      }),
    ];
  },

  addNodeView() {
    return ({ node, editor, getPos }) => {
      const dom = document.createElement('div');
      dom.setAttribute('data-type', 'math-block');
      dom.className =
        'my-3 rounded-panel border border-border bg-bg/60 px-4 py-3 text-center cursor-pointer hover:border-accent/50 transition-colors';

      const renderKatex = (latex: string) => {
        try {
          dom.innerHTML = katex.renderToString(latex, {
            displayMode: true,
            throwOnError: false,
          });
        } catch {
          dom.textContent = latex;
        }
      };

      renderKatex(String(node.attrs.latex ?? ''));

      dom.addEventListener('click', () => {
        if (!editor.isEditable) return;
        const next = window.prompt('Edit LaTeX equation:', String(node.attrs.latex ?? ''));
        if (next !== null && typeof getPos === 'function') {
          const pos = getPos();
          if (pos === undefined) return;
          editor
            .chain()
            .focus()
            .command(({ tr }) => {
              tr.setNodeMarkup(pos, undefined, { latex: next });
              return true;
            })
            .run();
        }
      });

      return {
        dom,
        update(updatedNode) {
          if (updatedNode.type.name !== 'mathBlock') return false;
          renderKatex(String(updatedNode.attrs.latex ?? ''));
          return true;
        },
      };
    };
  },

  addCommands() {
    return {
      insertMathBlock:
        (latex: string) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { latex },
          });
        },
    };
  },
});
