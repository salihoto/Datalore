import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { Table } from '@tiptap/extension-table';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TableRow from '@tiptap/extension-table-row';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import { Editor, EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  ListTodo,
  Quote,
  Redo2,
  Strikethrough,
  TerminalSquare,
  Undo2,
} from 'lucide-react';
import { ReactNode, useCallback, useEffect } from 'react';
import { Markdown } from 'tiptap-markdown';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface Props {
  className?: string;
  editable?: boolean;
  minHeight?: string;
  onChange?: (markdown: string) => void;
  placeholder?: string;
  value: string;
}

function ToolbarButton({
  active,
  children,
  disabled,
  onClick,
  title,
}: {
  active?: boolean;
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
  title: string;
}) {
  return (
    <Button
      className={cn(
        'text-muted-foreground hover:text-foreground size-7',
        active && 'bg-accent text-foreground'
      )}
      disabled={disabled}
      onClick={onClick}
      size="icon"
      title={title}
      type="button"
      variant="ghost">
      {children}
    </Button>
  );
}

function Toolbar({ editor }: { editor: Editor | null }) {
  const setLink = useCallback(() => {
    if (!editor) return;
    const previousUrl = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('URL', previousUrl ?? 'https://');
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();

      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }, [editor]);

  if (!editor) return null;

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b px-1.5 py-1">
      <ToolbarButton
        active={editor.isActive('heading', { level: 1 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        title="Heading 1">
        <Heading1 className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('heading', { level: 2 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        title="Heading 2">
        <Heading2 className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('heading', { level: 3 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        title="Heading 3">
        <Heading3 className="size-3.5" />
      </ToolbarButton>

      <span className="bg-border mx-1 h-5 w-px" />

      <ToolbarButton
        active={editor.isActive('bold')}
        onClick={() => editor.chain().focus().toggleBold().run()}
        title="Bold">
        <Bold className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('italic')}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        title="Italic">
        <Italic className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('strike')}
        onClick={() => editor.chain().focus().toggleStrike().run()}
        title="Strikethrough">
        <Strikethrough className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('code')}
        onClick={() => editor.chain().focus().toggleCode().run()}
        title="Inline code">
        <Code className="size-3.5" />
      </ToolbarButton>

      <span className="bg-border mx-1 h-5 w-px" />

      <ToolbarButton
        active={editor.isActive('bulletList')}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        title="Bullet list">
        <List className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('orderedList')}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        title="Numbered list">
        <ListOrdered className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('taskList')}
        onClick={() => editor.chain().focus().toggleTaskList().run()}
        title="Task list">
        <ListTodo className="size-3.5" />
      </ToolbarButton>

      <span className="bg-border mx-1 h-5 w-px" />

      <ToolbarButton
        active={editor.isActive('blockquote')}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        title="Quote">
        <Quote className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('codeBlock')}
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        title="Code block">
        <TerminalSquare className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('link')}
        onClick={setLink}
        title="Link">
        <LinkIcon className="size-3.5" />
      </ToolbarButton>

      <span className="bg-border mx-1 h-5 w-px" />

      <ToolbarButton
        disabled={!editor.can().chain().focus().undo().run()}
        onClick={() => editor.chain().focus().undo().run()}
        title="Undo">
        <Undo2 className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        disabled={!editor.can().chain().focus().redo().run()}
        onClick={() => editor.chain().focus().redo().run()}
        title="Redo">
        <Redo2 className="size-3.5" />
      </ToolbarButton>
    </div>
  );
}

export function RichTextEditor({
  className,
  editable = true,
  minHeight,
  onChange,
  placeholder = 'Write something…',
  value,
}: Props) {
  const editor = useEditor({
    content: value,
    editable,
    extensions: [
      StarterKit.configure({
        link: { openOnClick: !editable, autolink: true },
      }),
      Placeholder.configure({ placeholder }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Image,
      Table.configure({ resizable: false }),
      TableRow,
      TableCell,
      TableHeader,
      Markdown.configure({
        breaks: true,
        html: false,
        linkify: true,
        tightLists: true,
        transformPastedText: true,
      }),
    ],
    onUpdate({ editor }) {
      const md = editor.storage.markdown.getMarkdown();
      onChange?.(md);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const current = editor.storage.markdown?.getMarkdown?.() ?? '';
    if (current !== value) {
      editor.commands.setContent(value, false);
    }
  }, [value, editor]);

  useEffect(() => {
    editor?.setEditable(editable);
  }, [editor, editable]);

  return (
    <div
      className={cn(
        'flex flex-col overflow-hidden rounded-md',
        editable && 'border bg-background',
        className
      )}>
      {editable ? <Toolbar editor={editor} /> : null}
      <EditorContent
        className={cn(
          'prose prose-sm dark:prose-invert max-w-none px-3 py-2',
          '[&_.ProseMirror]:outline-none [&_.ProseMirror]:min-h-full',
          '[&_.ProseMirror_p.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]',
          '[&_.ProseMirror_p.is-editor-empty:first-child]:before:text-muted-foreground/60',
          '[&_.ProseMirror_p.is-editor-empty:first-child]:before:pointer-events-none',
          '[&_.ProseMirror_p.is-editor-empty:first-child]:before:float-left',
          '[&_.ProseMirror_p.is-editor-empty:first-child]:before:h-0',
          '[&_ul[data-type="taskList"]]:list-none [&_ul[data-type="taskList"]]:pl-0',
          '[&_ul[data-type="taskList"]_li]:flex [&_ul[data-type="taskList"]_li]:items-start [&_ul[data-type="taskList"]_li]:gap-2',
          '[&_ul[data-type="taskList"]_li_input]:mt-1.5',
          editable ? 'overflow-y-auto' : ''
        )}
        editor={editor}
        style={editable && minHeight ? { minHeight } : undefined}
      />
    </div>
  );
}
