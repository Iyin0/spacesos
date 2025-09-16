import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Bold, Italic, Underline, List, ListOrdered, Link, Image, Code, Quote, Undo, Redo, Eye, EyeOff } from 'lucide-react';

interface EmailEditorProps {
  initialContent?: string;
  onChange?: (content: string, markdown: string) => void;
  placeholder?: string;
  className?: string;
}

interface EditorState {
  content: string;
  markdown: string;
  isPreviewMode: boolean;
  canUndo: boolean;
  canRedo: boolean;
  activeFormats: {
    bold: boolean;
    italic: boolean;
    underline: boolean;
    insertUnorderedList: boolean;
    insertOrderedList: boolean;
    blockquote: boolean;
    code: boolean;
  };
}

const EmailEditor: React.FC<EmailEditorProps> = ({
  initialContent = '',
  onChange,
  placeholder = 'Start writing your email...',
  className = ''
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  // Initialize content - handle both HTML and Markdown input
  const initializeContent = (content: string) => {
    // Check if content looks like markdown (contains ** or * or other markdown syntax)
    const hasMarkdownSyntax = /(\*\*.*?\*\*|\*.*?\*|`.*?`|^#{1,6}\s|^\>\s|^\d+\.\s|^-\s)/m.test(content);
    
    if (hasMarkdownSyntax) {
      // If it's markdown, convert to HTML using inline conversion
      let html = content
        // Bold text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        // Italic text  
        .replace(/(?<!\*)\*([^\*\n]+?)\*(?!\*)/g, '<em>$1</em>')
        // Underline (keep as HTML)
        .replace(/<u>(.*?)<\/u>/g, '<u>$1</u>')
        // Inline code
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        // Blockquotes
        .replace(/^> (.*)$/gm, '<blockquote>$1</blockquote>')
        // Headers
        .replace(/^### (.*$)/gim, '<h3>$1</h3>')
        .replace(/^## (.*$)/gim, '<h2>$1</h2>')
        .replace(/^# (.*$)/gim, '<h1>$1</h1>')
        // Links
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
        // Images
        .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" style="max-width: 100%; height: auto;" />')
        // Line breaks
        .replace(/\n/g, '<br>');

      // Handle lists
      const lines = html.split('<br>');
      let result = [];
      let inUL = false;
      let inOL = false;

      for (let line of lines) {
        const trimmedLine = line.trim();
        
        // Unordered list
        if (trimmedLine.match(/^- (.+)/)) {
          if (!inUL) {
            if (inOL) {
              result.push('</ol>');
              inOL = false;
            }
            result.push('<ul>');
            inUL = true;
          }
          result.push(`<li>${trimmedLine.replace(/^- /, '')}</li>`);
        }
        // Ordered list
        else if (trimmedLine.match(/^\d+\. (.+)/)) {
          if (!inOL) {
            if (inUL) {
              result.push('</ul>');
              inUL = false;
            }
            result.push('<ol>');
            inOL = true;
          }
          result.push(`<li>${trimmedLine.replace(/^\d+\. /, '')}</li>`);
        }
        // Regular line
        else {
          if (inUL) {
            result.push('</ul>');
            inUL = false;
          }
          if (inOL) {
            result.push('</ol>');
            inOL = false;
          }
          if (trimmedLine) {
            result.push(trimmedLine);
          }
        }
      }

      // Close any remaining lists
      if (inUL) result.push('</ul>');
      if (inOL) result.push('</ol>');

      return {
        content: result.join(''),
        markdown: content
      };
    } else {
      // If it's HTML, convert to markdown using inline conversion
      const markdownContent = content
        .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
        .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
        .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
        .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
        .replace(/<u[^>]*>(.*?)<\/u>/gi, '<u>$1</u>')
        .replace(/<code[^>]*>(.*?)<\/code>/gi, '`$1`')
        .replace(/<blockquote[^>]*>(.*?)<\/blockquote>/gi, '> $1')
        .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1')
        .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1')
        .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1')
        .replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '[$2]($1)')
        .replace(/<img[^>]*src="([^"]*)"[^>]*alt="([^"]*)"[^>]*>/gi, '![$2]($1)')
        .replace(/<ul[^>]*>(.*?)<\/ul>/gi, (match, content) => {
          return content.replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n');
        })
        .replace(/<ol[^>]*>(.*?)<\/ol>/gi, (match, content) => {
          let counter = 1;
          return content.replace(/<li[^>]*>(.*?)<\/li>/gi, () => `${counter++}. $1\n`);
        })
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<div[^>]*>/gi, '\n')
        .replace(/<\/div>/gi, '')
        .replace(/<p[^>]*>/gi, '')
        .replace(/<\/p>/gi, '\n\n')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&amp;/gi, '&')
        .trim();

      return {
        content: content,
        markdown: markdownContent
      };
    }
  };

  const initialData = initializeContent(initialContent);
  
  const [state, setState] = useState<EditorState>({
    content: initialData.content,
    markdown: initialData.markdown,
    isPreviewMode: false,
    canUndo: false,
    canRedo: false,
    activeFormats: {
      bold: false,
      italic: false,
      underline: false,
      insertUnorderedList: false,
      insertOrderedList: false,
      blockquote: false,
      code: false,
    }
  });

  // Convert HTML to Markdown (simplified conversion)
  const htmlToMarkdown = useCallback((html: string): string => {
    return html
      .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
      .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
      .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
      .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
      .replace(/<u[^>]*>(.*?)<\/u>/gi, '<u>$1</u>')
      .replace(/<code[^>]*>(.*?)<\/code>/gi, '`$1`')
      .replace(/<blockquote[^>]*>(.*?)<\/blockquote>/gi, '> $1')
      .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1')
      .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1')
      .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1')
      .replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '[$2]($1)')
      .replace(/<img[^>]*src="([^"]*)"[^>]*alt="([^"]*)"[^>]*>/gi, '![$2]($1)')
      .replace(/<ul[^>]*>(.*?)<\/ul>/gi, (match, content) => {
        return content.replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n');
      })
      .replace(/<ol[^>]*>(.*?)<\/ol>/gi, (match, content) => {
        let counter = 1;
        return content.replace(/<li[^>]*>(.*?)<\/li>/gi, () => `${counter++}. $1\n`);
      })
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<div[^>]*>/gi, '\n')
      .replace(/<\/div>/gi, '')
      .replace(/<p[^>]*>/gi, '')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&amp;/gi, '&')
      .trim();
  }, []);

  // Convert Markdown to HTML (improved conversion)
  const markdownToHtml = useCallback((markdown: string): string => {
    let html = markdown
      // Bold text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      // Italic text  
      .replace(/(?<!\*)\*([^\*\n]+?)\*(?!\*)/g, '<em>$1</em>')
      // Underline (keep as HTML)
      .replace(/<u>(.*?)<\/u>/g, '<u>$1</u>')
      // Inline code
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      // Blockquotes
      .replace(/^> (.*)$/gm, '<blockquote>$1</blockquote>')
      // Headers
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      // Links
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
      // Images
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" style="max-width: 100%; height: auto;" />')
      // Line breaks
      .replace(/\n/g, '<br>');

    // Handle lists
    const lines = html.split('<br>');
    let result = [];
    let inUL = false;
    let inOL = false;

    for (let line of lines) {
      const trimmedLine = line.trim();
      
      // Unordered list
      if (trimmedLine.match(/^- (.+)/)) {
        if (!inUL) {
          if (inOL) {
            result.push('</ol>');
            inOL = false;
          }
          result.push('<ul>');
          inUL = true;
        }
        result.push(`<li>${trimmedLine.replace(/^- /, '')}</li>`);
      }
      // Ordered list
      else if (trimmedLine.match(/^\d+\. (.+)/)) {
        if (!inOL) {
          if (inUL) {
            result.push('</ul>');
            inUL = false;
          }
          result.push('<ol>');
          inOL = true;
        }
        result.push(`<li>${trimmedLine.replace(/^\d+\. /, '')}</li>`);
      }
      // Regular line
      else {
        if (inUL) {
          result.push('</ul>');
          inUL = false;
        }
        if (inOL) {
          result.push('</ol>');
          inOL = false;
        }
        if (trimmedLine) {
          result.push(trimmedLine);
        }
      }
    }

    // Close any remaining lists
    if (inUL) result.push('</ul>');
    if (inOL) result.push('</ol>');

    return result.join('');
  }, []);

  // Check active formatting states
  const updateActiveFormats = useCallback(() => {
    const activeFormats = {
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      insertUnorderedList: document.queryCommandState('insertUnorderedList'),
      insertOrderedList: document.queryCommandState('insertOrderedList'),
      blockquote: false,
      code: false,
    };

    // Check for blockquote and code manually since queryCommandState doesn't work reliably for these
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      let element = range.commonAncestorContainer;
      
      // Traverse up to find parent elements
      while (element && element.nodeType !== Node.ELEMENT_NODE) {
        element = element.parentNode!;
      }
      
      while (element && element !== editorRef.current) {
        const tagName = (element as Element).tagName?.toLowerCase();
        if (tagName === 'blockquote') {
          activeFormats.blockquote = true;
        }
        if (tagName === 'code' || tagName === 'pre') {
          activeFormats.code = true;
        }
        element = element.parentNode!;
      }
    }

    setState(prev => ({
      ...prev,
      activeFormats
    }));
  }, []);

  const updateContent = useCallback((newContent: string) => {
    const markdown = htmlToMarkdown(newContent);
    const newState = {
      ...state,
      content: newContent,
      markdown,
      canUndo: true
    };
    setState(newState);
    onChange?.(newContent, markdown);
    
    // Update active formats after content change
    setTimeout(updateActiveFormats, 0);
  }, [state, htmlToMarkdown, onChange, updateActiveFormats]);

  const execCommand = useCallback((command: string, value?: string) => {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      updateContent(editorRef.current.innerHTML);
    }
    // Update active formats after command execution
    setTimeout(updateActiveFormats, 0);
  }, [updateContent, updateActiveFormats]);

  const handleInput = useCallback(() => {
    if (editorRef.current) {
      updateContent(editorRef.current.innerHTML);
    }
  }, [updateContent]);

  const handleSelectionChange = useCallback(() => {
    if (!state.isPreviewMode && document.activeElement === editorRef.current) {
      updateActiveFormats();
    }
  }, [state.isPreviewMode, updateActiveFormats]);

  // Add event listeners for selection change
  useEffect(() => {
    document.addEventListener('selectionchange', handleSelectionChange);
    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange);
    };
  }, [handleSelectionChange]);

  const insertLink = useCallback(() => {
    const url = prompt('Enter URL:');
    if (url) {
      execCommand('createLink', url);
    }
  }, [execCommand]);

  const insertImage = useCallback(() => {
    const url = prompt('Enter image URL:');
    if (url) {
      execCommand('insertImage', url);
    }
  }, [execCommand]);

  const togglePreview = useCallback(() => {
    setState(prev => ({
      ...prev,
      isPreviewMode: !prev.isPreviewMode
    }));
  }, []);

  useEffect(() => {
    if (editorRef.current && !state.isPreviewMode) {
      editorRef.current.innerHTML = state.content;
    }
  }, [state.isPreviewMode]);

  const toolbarButtons = [
    { command: 'bold', icon: Bold, title: 'Bold', key: 'bold' as keyof typeof state.activeFormats },
    { command: 'italic', icon: Italic, title: 'Italic', key: 'italic' as keyof typeof state.activeFormats },
    { command: 'underline', icon: Underline, title: 'Underline', key: 'underline' as keyof typeof state.activeFormats },
    { command: 'insertUnorderedList', icon: List, title: 'Bullet List', key: 'insertUnorderedList' as keyof typeof state.activeFormats },
    { command: 'insertOrderedList', icon: ListOrdered, title: 'Numbered List', key: 'insertOrderedList' as keyof typeof state.activeFormats },
    { command: 'formatBlock', icon: Quote, title: 'Quote', value: 'blockquote', key: 'blockquote' as keyof typeof state.activeFormats },
    { command: 'formatBlock', icon: Code, title: 'Code Block', value: 'pre', key: 'code' as keyof typeof state.activeFormats }
  ];

  return (
    <div className={`border border-gray-300 rounded-lg overflow-hidden ${className}`}>
      {/* Toolbar */}
      <div className="bg-gray-50 border-b border-gray-200 p-1 flex flex-wrap gap-1">
        {toolbarButtons.map((button, index) => {
          const isActive = state.activeFormats[button.key];
          return (
            <button
              key={index}
              onClick={() => execCommand(button.command, button.value)}
              className={`p-2 rounded transition-colors ${
                isActive 
                  ? 'bg-blue-100 text-blue-600 border border-blue-300' 
                  : 'hover:bg-gray-200'
              }`}
              title={button.title}
              type="button"
            >
              <button.icon size={12} />
            </button>
          );
        })}
        
        <div className="w-px bg-gray-300 mx-1" />
        
        <button
          onClick={insertLink}
          className="p-1 rounded hover:bg-gray-200 transition-colors"
          title="Insert Link"
          type="button"
        >
          <Link size={12} />
        </button>
        
        <button
          onClick={insertImage}
          className="p-1 rounded hover:bg-gray-200 transition-colors"
          title="Insert Image"
          type="button"
        >
          <Image size={12} />
        </button>
        
        <div className="w-px bg-gray-300 mx-1" />
        
        <button
          onClick={() => execCommand('undo')}
          className="p-1 rounded hover:bg-gray-200 transition-colors disabled:opacity-50"
          title="Undo"
          type="button"
          disabled={!state.canUndo}
        >
          <Undo size={12} />
        </button>
        
        <button
          onClick={() => execCommand('redo')}
          className="p-1 rounded hover:bg-gray-200 transition-colors disabled:opacity-50"
          title="Redo"
          type="button"
          disabled={!state.canRedo}
        >
          <Redo size={12} />
        </button>
        
        <div className="w-px bg-gray-300 mx-1" />
        
        <button
          onClick={togglePreview}
          className={`p-1 rounded transition-colors ${
            state.isPreviewMode ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-200'
          }`}
          title={state.isPreviewMode ? 'Edit Mode' : 'Preview Mode'}
          type="button"
        >
          {state.isPreviewMode ? <EyeOff size={12} /> : <Eye size={12} />}
        </button>
      </div>

      {/* Editor/Preview Area */}
      <div className="min-h-[300px] max-h-[500px] overflow-y-auto">
        {state.isPreviewMode ? (
          <div 
            className="p-4 prose max-w-none"
            dangerouslySetInnerHTML={{ __html: markdownToHtml(state.markdown) }}
          />
        ) : (
          <div
            ref={editorRef}
            contentEditable
            onInput={handleInput}
            onMouseUp={updateActiveFormats}
            onKeyUp={updateActiveFormats}
            className="p-4 min-h-[300px] outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset"
            style={{ 
              lineHeight: '1.6',
              fontFamily: 'system-ui, -apple-system, sans-serif'
            }}
            data-placeholder={placeholder}
            suppressContentEditableWarning={true}
          />
        )}
      </div>

      {/* Status Bar */}
      <div className="bg-gray-50 border-t border-gray-200 px-4 py-2 text-sm text-gray-600">
        <div className="flex justify-between items-center">
          <span>
            {state.isPreviewMode ? 'Preview Mode' : 'Edit Mode'} | 
            Characters: {state.content.replace(/<[^>]*>/g, '').length}
          </span>
          <span className="text-xs">
            Supports Markdown formatting
          </span>
        </div>
      </div>

      {/* CSS for placeholder */}
      <style jsx>{`
        [contenteditable][data-placeholder]:empty::before {
          content: attr(data-placeholder);
          color: #9ca3af;
          pointer-events: none;
        }
        
        [contenteditable] {
          caret-color: #3b82f6;
        }
        
        [contenteditable] strong {
          font-weight: 600;
        }
        
        [contenteditable] em {
          font-style: italic;
        }
        
        [contenteditable] u {
          text-decoration: underline;
        }
        
        [contenteditable] code {
          background-color: #f3f4f6;
          padding: 2px 4px;
          border-radius: 3px;
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          font-size: 0.875em;
        }
        
        [contenteditable] blockquote {
          border-left: 4px solid #e5e7eb;
          padding-left: 16px;
          margin: 8px 0;
          color: #6b7280;
          font-style: italic;
        }
        
        [contenteditable] ul, [contenteditable] ol {
          padding-left: 24px;
          margin: 8px 0;
        }
        
        [contenteditable] li {
          margin: 4px 0;
        }
        
        [contenteditable] a {
          color: #3b82f6;
          text-decoration: underline;
        }
        
        [contenteditable] img {
          max-width: 100%;
          height: auto;
          border-radius: 4px;
        }
      `}</style>
    </div>
  );
};

export default EmailEditor;
