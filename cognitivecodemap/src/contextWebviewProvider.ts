import * as vscode from 'vscode';
import { generateContext, parseContextSections } from './client';

export class ContextWebviewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'cognitiveCodeMap.contextWebview';
    
    private _view?: vscode.WebviewView;
    private _currentContent: string = '';
    private _isLoading: boolean = false;

    constructor(private readonly _extensionUri: vscode.Uri) {}

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };

        webviewView.webview.html = this._getHtmlForWebview();

        webviewView.webview.onDidReceiveMessage(
            async (message) => {
                if (message.type === 'generateContext') {
                    await this.generateForActiveFile();
                }
            }
        );
    }

    public async generateForActiveFile() {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage("Please open a code file first.");
            return;
        }

        this._isLoading = true;
        this._updateWebviewContent(this._getLoadingHtml());

        const code = editor.document.getText();
        const fileName = editor.document.fileName.split('/').pop() || 'unknown.ts';

        try {
            const markdown = await generateContext(code, fileName);
            const sections = parseContextSections(markdown);
            
            const htmlContent = this._renderSectionsAsHtml(sections);
            this._currentContent = htmlContent;
            this._updateWebviewContent(htmlContent);
        } catch (error) {
            this._updateWebviewContent(this._getErrorHtml(String(error)));
        } finally {
            this._isLoading = false;
        }
    }

    private _renderSectionsAsHtml(sections: { title: string, content: string }[]): string {
        return sections.map(section => `
            <details open class="section-details">
                <summary class="section-summary">
                    <span class="section-icon">📋</span>
                    <h3 class="section-title">${section.title}</h3>
                </summary>
                <div class="section-content">
                    ${this._markdownToHtml(section.content)}
                </div>
            </details>
        `).join('');
    }

    private _markdownToHtml(markdown: string): string {
        // Convert markdown to HTML
        let html = markdown
            // Headers
            .replace(/^### (.*$)/gim, '<h4>$1</h4>')
            .replace(/^## (.*$)/gim, '<h3>$1</h3>')
            .replace(/^# (.*$)/gim, '<h2>$1</h2>')
            // Bold
            .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
            // Italic
            .replace(/\*(.*)\*/gim, '<em>$1</em>')
            // Code blocks
            .replace(/```(\w+)?\n([\s\S]*?)```/gim, '<pre class="code-block"><code>$2</code></pre>')
            // Inline code
            .replace(/`([^`]+)`/gim, '<code class="inline-code">$1</code>')
            // Bullet points
            .replace(/^\s*[\-\*]\s+(.*)$/gim, '<li>$1</li>')
            // Line breaks
            .replace(/\n/gim, '<br>');

        // Wrap consecutive <li> elements in <ul>
        html = html.replace(/(<li>.*?<\/li>(<br>)?)+/gim, (match) => {
            return `<ul class="bullet-list">${match.replace(/<br>/g, '')}</ul>`;
        });

        return html;
    }

    private _getHtmlForWebview(): string {
        return `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>AI Context</title>
                <style>
                    body {
                        font-family: var(--vscode-font-family);
                        padding: 16px;
                        color: var(--vscode-foreground);
                        background-color: var(--vscode-editor-background);
                        line-height: 1.6;
                    }
                    .header {
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        margin-bottom: 20px;
                        padding-bottom: 12px;
                        border-bottom: 1px solid var(--vscode-widget-border);
                    }
                    .header h2 {
                        margin: 0;
                        font-size: 16px;
                        font-weight: 600;
                    }
                    .generate-btn {
                        background-color: var(--vscode-button-background);
                        color: var(--vscode-button-foreground);
                        border: none;
                        padding: 6px 12px;
                        border-radius: 3px;
                        cursor: pointer;
                        font-size: 13px;
                        display: flex;
                        align-items: center;
                        gap: 6px;
                    }
                    .generate-btn:hover {
                        background-color: var(--vscode-button-hoverBackground);
                    }
                    .generate-btn:disabled {
                        opacity: 0.6;
                        cursor: not-allowed;
                    }
                    .section-details {
                        margin-bottom: 16px;
                        border: 1px solid var(--vscode-widget-border);
                        border-radius: 6px;
                        overflow: hidden;
                    }
                    .section-summary {
                        background-color: var(--vscode-editor-inactiveSelectionBackground);
                        padding: 12px 16px;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        gap: 8px;
                        user-select: none;
                    }
                    .section-summary:hover {
                        background-color: var(--vscode-list-hoverBackground);
                    }
                    .section-title {
                        margin: 0;
                        font-size: 14px;
                        font-weight: 600;
                    }
                    .section-icon {
                        font-size: 16px;
                    }
                    .section-content {
                        padding: 16px;
                        background-color: var(--vscode-editor-background);
                    }
                    .bullet-list {
                        margin: 8px 0;
                        padding-left: 24px;
                    }
                    .bullet-list li {
                        margin-bottom: 8px;
                    }
                    .code-block {
                        background-color: var(--vscode-textCodeBlock-background);
                        padding: 12px;
                        border-radius: 4px;
                        overflow-x: auto;
                        font-family: var(--vscode-editor-font-family);
                        font-size: 12px;
                        margin: 8px 0;
                    }
                    .inline-code {
                        background-color: var(--vscode-textCodeBlock-background);
                        padding: 2px 6px;
                        border-radius: 3px;
                        font-family: var(--vscode-editor-font-family);
                        font-size: 12px;
                    }
                    h3, h4 {
                        margin-top: 12px;
                        margin-bottom: 8px;
                        color: var(--vscode-editor-foreground);
                    }
                    strong {
                        color: var(--vscode-textLink-foreground);
                    }
                    .loading, .error, .empty-state {
                        text-align: center;
                        padding: 40px 20px;
                        color: var(--vscode-descriptionForeground);
                    }
                    .error {
                        color: var(--vscode-errorForeground);
                    }
                    .spinner {
                        display: inline-block;
                        width: 20px;
                        height: 20px;
                        border: 2px solid var(--vscode-progressBar-background);
                        border-top-color: var(--vscode-button-background);
                        border-radius: 50%;
                        animation: spin 0.8s linear infinite;
                        margin-bottom: 12px;
                    }
                    @keyframes spin {
                        to { transform: rotate(360deg); }
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h2>🤖 AI Context (LLM)</h2>
                    <button class="generate-btn" id="generateBtn" onclick="generateContext()">
                        <span>⟳</span>
                        <span>Generate Context</span>
                    </button>
                </div>
                <div id="content">
                    <div class="empty-state">
                        <p>Click "Generate Context" to analyze the active file</p>
                    </div>
                </div>
                <script>
                    const vscode = acquireVsCodeApi();
                    
                    function generateContext() {
                        document.getElementById('generateBtn').disabled = true;
                        vscode.postMessage({ type: 'generateContext' });
                    }
                    
                    window.addEventListener('message', event => {
                        const message = event.data;
                        if (message.type === 'updateContent') {
                            document.getElementById('content').innerHTML = message.html;
                            document.getElementById('generateBtn').disabled = false;
                        }
                    });
                </script>
            </body>
            </html>
        `;
    }

    private _getLoadingHtml(): string {
        return `
            <div class="loading">
                <div class="spinner"></div>
                <p>Generating cognitive context using Groq AI...</p>
            </div>
        `;
    }

    private _getErrorHtml(error: string): string {
        return `
            <div class="error">
                <h3>⚠️ Error</h3>
                <p>${error}</p>
            </div>
        `;
    }

    private _updateWebviewContent(html: string) {
        if (this._view) {
            this._view.webview.postMessage({ type: 'updateContent', html });
        }
    }
}