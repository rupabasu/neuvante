"use client";

import React, { useRef, useEffect } from "react";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Type,
  Trash2,
} from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  heightClass?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Write description here...",
  heightClass = "min-h-[150px]",
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const isFirstMount = useRef(true);

  // Sync value from prop to contenteditable on mount or external changes
  useEffect(() => {
    if (editorRef.current) {
      if (isFirstMount.current || editorRef.current.innerHTML !== value) {
        editorRef.current.innerHTML = value || "";
        isFirstMount.current = false;
      }
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const executeCommand = (command: string, value: string = "") => {
    document.execCommand(command, false, value);
    handleInput();
  };

  return (
    <div className="w-full border border-neutral-200 bg-white rounded-md overflow-hidden focus-within:border-neutral-900 transition duration-200 font-sans">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 bg-neutral-50 px-3 py-2 border-b border-neutral-200 select-none">
        <button
          type="button"
          onClick={() => executeCommand("bold")}
          className="p-1.5 rounded hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
          title="Bold"
        >
          <Bold size={15} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("italic")}
          className="p-1.5 rounded hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
          title="Italic"
        >
          <Italic size={15} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("underline")}
          className="p-1.5 rounded hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
          title="Underline"
        >
          <Underline size={15} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("strikeThrough")}
          className="p-1.5 rounded hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
          title="Strikethrough"
        >
          <Strikethrough size={15} />
        </button>

        <div className="h-4 w-[1px] bg-neutral-200 mx-1" />

        <button
          type="button"
          onClick={() => executeCommand("insertUnorderedList")}
          className="p-1.5 rounded hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
          title="Bullet List"
        >
          <List size={15} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("insertOrderedList")}
          className="p-1.5 rounded hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
          title="Numbered List"
        >
          <ListOrdered size={15} />
        </button>

        <div className="h-4 w-[1px] bg-neutral-200 mx-1" />

        <button
          type="button"
          onClick={() => executeCommand("justifyLeft")}
          className="p-1.5 rounded hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
          title="Align Left"
        >
          <AlignLeft size={15} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("justifyCenter")}
          className="p-1.5 rounded hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
          title="Align Center"
        >
          <AlignCenter size={15} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("justifyRight")}
          className="p-1.5 rounded hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
          title="Align Right"
        >
          <AlignRight size={15} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("justifyFull")}
          className="p-1.5 rounded hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
          title="Justify"
        >
          <AlignJustify size={15} />
        </button>

        <div className="h-4 w-[1px] bg-neutral-200 mx-1" />

        <button
          type="button"
          onClick={() => executeCommand("formatBlock", "<h3>")}
          className="p-1.5 rounded hover:bg-neutral-200 text-neutral-600 transition font-bold text-xs cursor-pointer"
          title="Heading H3"
        >
          H3
        </button>
        <button
          type="button"
          onClick={() => executeCommand("formatBlock", "<h4>")}
          className="p-1.5 rounded hover:bg-neutral-200 text-neutral-600 transition font-bold text-xs cursor-pointer"
          title="Heading H4"
        >
          H4
        </button>
        <button
          type="button"
          onClick={() => executeCommand("formatBlock", "<p>")}
          className="p-1.5 rounded hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
          title="Paragraph"
        >
          <Type size={15} />
        </button>

        <div className="h-4 w-[1px] bg-neutral-200 mx-1" />

        <button
          type="button"
          onClick={() => {
            if (editorRef.current) {
              editorRef.current.innerHTML = "";
              onChange("");
            }
          }}
          className="p-1.5 rounded hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
          title="Clear Formatting"
        >
          <Trash2 size={15} />
        </button>
      </div>

      {/* Editor Content Area */}
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        className={`px-4 py-3 outline-none text-sm text-neutral-850 leading-relaxed overflow-y-auto prose prose-sm max-w-none bg-white ${heightClass}`}
        style={{ minHeight: "100px" }}
      />
    </div>
  );
}
