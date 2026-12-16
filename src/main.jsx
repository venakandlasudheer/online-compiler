import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import CodeMirror from '@uiw/react-codemirror';
import { cpp } from '@codemirror/lang-cpp';
import { java } from '@codemirror/lang-java';
import { python } from '@codemirror/lang-python';
import { StreamLanguage } from '@codemirror/language';
import { csharp } from '@codemirror/legacy-modes/mode/clike';
import './style.css';

const LANGS = { c: 'C', cpp: 'C++', java: 'Java', python: 'Python', csharp: 'C#' };
const TEMPLATES = {
  c: ['#include <stdio.h>', '', 'int main() {', '    printf("Hello, World!\\n");', '    return 0;', '}'].join('\n'),
  cpp: ['#include <iostream>', 'using namespace std;', '', 'int main() {', '    cout << "Hello, World!" << endl;', '    return 0;', '}'].join('\n'),
  java: ['public class Main {', '    public static void main(String[] args) {', '        System.out.println("Hello, World!");', '    }', '}'].join('\n'),
  python: 'print("Hello, World!")',
  csharp: ['using System;', '', 'class Program {', '    static void Main() {', '        Console.WriteLine("Hello, World!");', '    }', '}'].join('\n'),
};
const EDITOR_LANGUAGES = {
  c: cpp(), cpp: cpp(), java: java(), python: python(),
  csharp: StreamLanguage.define(csharp),
};

async function api(url, method = 'GET', body) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Server error. Check the settings.');
  return data;
}

function App() {
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState(TEMPLATES.python);
  const [stdin, setStdin] = useState('');
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState('');
  const [link, setLink] = useState('');

  // Open a shared program from ?p=ID
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('p');
    if (id) api(`/api/share?id=${id}`).then((p) => { setLanguage(p.language); setCode(p.code); setStdin(p.stdin || ''); }).catch((e) => setMsg(e.message));
  }, []);

  const guard = async (task) => { try { setMsg(''); await task(); } catch (e) { setMsg(e.message); } };

  function changeLanguage(next) {
    if (code === TEMPLATES[language] || !code.trim()) setCode(TEMPLATES[next]);  // keep the user's own code
    setLanguage(next);
  }
  async function run() {
    setRunning(true); setResult(null);
    try {
      await guard(async () => setResult(await api('/api/run', 'POST', { language, code, stdin })));
    } finally {
      setRunning(false);
    }
  }
  const share = () => guard(async () => {
    const { id } = await api('/api/share', 'POST', { language, code, stdin });
    const url = `${location.origin}/?p=${id}`;
    setLink(url);
    try { await navigator.clipboard.writeText(url); } catch { /* the link is shown anyway */ }
  });
  return (
    <main>
      <header>
        <h1>Online Compiler</h1>
        <select value={language} onChange={(e) => changeLanguage(e.target.value)} aria-label="language">
          {Object.entries(LANGS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button onClick={run} disabled={running || !code.trim()}>{running ? 'Running…' : '▶ Run'}</button>
        <button className="plain" onClick={share}>Share</button>
        <button className="plain" onClick={() => { setCode(TEMPLATES[language]); setResult(null); setLink(''); }}>Reset</button>
      </header>
      {link && <p className="link">Link copied: <a href={link}>{link}</a></p>}
      {msg && <p role="alert">{msg}</p>}
      <div className="layout">
        <div className="code-editor" aria-label="code editor" onKeyDownCapture={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(); }
        }}>
          <CodeMirror
            value={code}
            height="520px"
            theme="dark"
            extensions={[EDITOR_LANGUAGES[language]]}
            onChange={setCode}
            basicSetup={{ tabSize: 4, foldGutter: false, lineNumbers: true }}
            aria-label="code"
          />
        </div>
        <div className="side">
          <label>Input (stdin)
            <textarea spellCheck="false" value={stdin} onChange={(e) => setStdin(e.target.value)} placeholder="One value per line" />
          </label>
          <div className="output">
            <b>Output</b>
            {!result && <p className="hint">Press Run (or Cmd/Ctrl + Enter)</p>}
            {result && (
              <>
                <div><b className={result.ok ? 'good' : 'bad'}>{result.status}</b>
                  {result.time != null && <small> · {result.time}s · {Math.round(result.memory / 1024)} MB</small>}</div>
                {result.stdout && <pre>{result.stdout}</pre>}
                {result.compile && <pre className="bad">{result.compile}</pre>}
                {result.stderr && <pre className="bad">{result.stderr}</pre>}
                {result.message && <pre className="bad">{result.message}</pre>}
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);
