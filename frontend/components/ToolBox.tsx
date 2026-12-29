'use client';

import type { Tool } from '../lib/tools';
import AudioTool from './AudioTool';
import Dictation from './Dictation';
import TranscribeTool from './TranscribeTool';

/** The working part of a tool page. */
export default function ToolBox({ tool }: { tool: Tool }) {
  if (tool.kind === 'dictation') return <Dictation tool={tool} />;
  if (tool.kind === 'audio') return <AudioTool tool={tool} />;
  return <TranscribeTool tool={tool} />;
}
