"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContextProvider = void 0;
const vscode = __importStar(require("vscode"));
const client_1 = require("./client");
class ContextProvider {
    _onDidChangeTreeData = new vscode.EventEmitter();
    onDidChangeTreeData = this._onDidChangeTreeData.event;
    currentSections = [];
    isLoading = false;
    refresh() { this._onDidChangeTreeData.fire(); }
    getTreeItem(element) {
        return element;
    }
    async getChildren(element) {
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
                item.sectionContent = section.content;
                item.sectionTitle = section.title;
                return item;
            });
        }
        // If expanding a section, return its content as readable lines
        const sectionContent = element.sectionContent;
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
        const markdown = await (0, client_1.generateContext)(code, fileName);
        console.log('[ContextProvider] API response received:', markdown.substring(0, 100) + '...');
        // Parse into 5 sections
        this.currentSections = (0, client_1.parseContextSections)(markdown);
        this.isLoading = false;
        this.refresh();
        console.log('[ContextProvider] Generated', this.currentSections.length, 'sections');
    }
}
exports.ContextProvider = ContextProvider;
//# sourceMappingURL=context_provider.js.map