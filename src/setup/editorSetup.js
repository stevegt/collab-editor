// File: src/setup/editorSetup.js
import { EditorView } from '@codemirror/view';
import { EditorState, Compartment } from '@codemirror/state';
import { yCollab } from 'y-codemirror.next';
import { remoteCursorPlugin } from '../ui/remoteCursorPlugin.js';
import { history, undo, redo } from '@codemirror/commands';
import { keymap } from '@codemirror/view';
import { lineNumbers } from '@codemirror/view';
import { markdown } from '@codemirror/lang-markdown';

// Import individual extensions instead of basicSetup to avoid conflicts
import { highlightSpecialChars, drawSelection, highlightSelectionMatches, keymap as kmExtension } from '@codemirror/view';
import { foldGutter, indentOnInput, bracketMatching, foldKeymap } from '@codemirror/language';
import { defaultKeymap, searchKeymap, historyKeymap } from '@codemirror/commands';
import { searchPanelKeymap } from '@codemirror/search';
import { autocompletion, completionKeymap, closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { lintKeymap } from '@codemirror/lint';

/**
 * Creates a custom basic setup without line numbers to avoid conflicts
 * This replicates basicSetup functionality while excluding line numbers
 * which are managed separately through a compartment
 */
const customBasicSetup = [
  highlightSpecialChars(),
  history(),
  foldGutter(),
  drawSelection(),
  EditorState.allowMultipleSelections.of(true),
  indentOnInput(),
  bracketMatching(),
  closeBrackets(),
  autocompletion(),
  highlightSelectionMatches(),
  keymap.of([
    ...closeBracketsKeymap,
    ...defaultKeymap,
    ...searchKeymap,
    ...historyKeymap,
    ...foldKeymap,
    ...completionKeymap,
    ...lintKeymap,
    ...searchPanelKeymap
  ])
];

/**
 * Initializes the CodeMirror editor with proper line number compartment management.
 * Uses individual extensions instead of basicSetup for complete control over line numbers.
 * 
 * @param {Y.Doc} ydoc - The Yjs document
 * @param {WebsocketProvider} provider - The Yjs WebSocket provider
 * @param {Y.Text} ytext - The shared Yjs text type
 * @param {awareness} awareness - Awareness instance for cursors, users
 * @returns {EditorView} - The initialized CodeMirror editor view
 */
export function setupEditor(ydoc, provider, ytext, awareness) {
  const editorElement = document.querySelector('#editor');

  // Create compartment for line numbers (allows dynamic reconfiguration)
  const lineNumberCompartment = new Compartment();
  
  // Check if line numbers should be enabled (default: true)
  const lineNumbersEnabled = localStorage.getItem('line-numbers-enabled') !== 'false';
  
  // Create line numbers extension
  const lineNumbersExtension = lineNumbers({
    domEventHandlers: {
      // Optional: Handle click events on line numbers
      mousedown: (view, line, event) => {
        // You could implement line selection here if needed
        console.log('Line number clicked:', line.from);
        return false; // Don't prevent default behavior
      }
    }
  });

  const state = EditorState.create({
    doc: '',
    extensions: [
      // Use custom basic setup that excludes line numbers
      customBasicSetup,
      markdown(),
      // Custom keybindings for undo/redo
      keymap.of([
        { key: "Ctrl-z", run: undo },
        { key: "Ctrl-y", run: redo },
        { key: "Ctrl-Shift-z", run: redo }
      ]),
      // Use compartment to manage line numbers exclusively
      lineNumberCompartment.of(lineNumbersEnabled ? lineNumbersExtension : []),
      yCollab(ytext, awareness, { clientID: ydoc.clientID }),
      ...remoteCursorPlugin(awareness, ydoc.clientID)
    ]
  });

  const view = new EditorView({
    state,
    parent: editorElement
  });

  // Make compartment and extension globally available for menu system
  window.editorLineNumberCompartment = lineNumberCompartment;
  window.lineNumbersExtension = lineNumbersExtension;
  window.editorView = view;

  // Log setup completion
  console.log('CodeMirror editor initialized with exclusive line number control');
  console.log('Line numbers initially:', lineNumbersEnabled ? 'enabled' : 'disabled');
  console.log('Using custom basic setup to avoid extension conflicts');

  return view;
}

