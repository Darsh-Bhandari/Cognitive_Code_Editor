import * as vscode from 'vscode';
import { generateContext, parseContextSections } from './client';

export class ContextProvider implements vscode.TreeDataProvider<vscode.TreeItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<vscode.TreeItem | undefined | void>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

    private currentSections: { title: string, content: string }[] = [];
    private isLoading = false;

    refresh() { this._onDidChangeTreeData.fire(); }

    getTreeItem(element: vscode.TreeItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: vscode.TreeItem): Promise<vscode.TreeItem[]> {
        // If we are at the root of Tab 2
        if (!element) {
            if (this.isLoading) {
                return [new vscode.TreeItem("🔄 Generating cognitive context...")];
            }

            if (this.currentSections.length === 0) {
                return [new vscode.TreeItem("Click the refresh icon above to generate context for the active file.")];
            }

            // Return the 5 collapsible sections
            return this.currentSections.map((section, index) => {
                const item = new vscode.TreeItem(section.title, vscode.TreeItemCollapsibleState.Expanded);
                item.tooltip = section.content;
                item.description = `${section.content.split('\n').length} lines`;
                item.contextValue = `section-${index}`;
                
                // Store content for when this item is expanded
                (item as any).sectionContent = section.content;
                (item as any).sectionTitle = section.title;
                
                return item;
            });
        }

        // If expanding a section, return its content as readable lines
        const sectionContent = (element as any).sectionContent as string;
        if (sectionContent) {
            // Split content into paragraphs/lines for better readability
            const lines = sectionContent.split('\n\n').filter(line => line.trim().length > 0);
            
            return lines.map((line, idx) => {
                const lineItem = new vscode.TreeItem(line.trim());
                lineItem.tooltip = line.trim();
                lineItem.description = `Line ${idx + 1}`;
                lineItem.contextValue = 'content-line';
                return lineItem;
            });
        }

        return [];
    }

    // Triggered by the user or file change
    async generateForActiveFile() {
        console.log('[ContextProvider] generateForActiveFile called');
        
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            console.log('[ContextProvider] No active editor');
            vscode.window.showWarningMessage("Please open a code file first.");
            return;
        }

        console.log('[ContextProvider] Active file:', editor.document.fileName);
        this.isLoading = true;
        this.refresh();

        const code = editor.document.getText();
        const fileName = editor.document.fileName.split('/').pop() || 'unknown.ts';

        console.log('[ContextProvider] Calling Groq API for:', fileName);
        
        // Call Groq API
        const markdown = await generateContext(code, fileName);
        
        console.log('[ContextProvider] API response received:', markdown.substring(0, 100) + '...');
        
        // Parse into 5 sections
        this.currentSections = parseContextSections(markdown);
        this.isLoading = false;
        this.refresh();
        
        console.log('[ContextProvider] Generated', this.currentSections.length, 'sections');
    }
}