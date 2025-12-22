import { readFileSync } from 'fs'
import { join } from 'path'
import MermaidViewer from './components/MermaidViewer'

/**
 * Load Mermaid diagram from file
 */
function loadMermaidFile(): string {
  try {
    const filePath = join(process.cwd(), 'public', 'motorbikes.mmd')
    const fileContents = readFileSync(filePath, 'utf-8')
    return fileContents.trim()
  } catch (error) {
    console.error('Error loading Mermaid file:', error)
    return 'flowchart LR\nError --> LoadingDiagram'
  }
}

/**
 * Main page component
 */
export default function Home() {
  const mermaidSource = loadMermaidFile()

  return <MermaidViewer mermaidSource={mermaidSource} />
}

