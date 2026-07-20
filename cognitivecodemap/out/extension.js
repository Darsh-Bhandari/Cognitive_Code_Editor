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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const contextWebviewProvider_1 = require("./contextWebviewProvider");
function activate(context) {
    console.log('CognitiveCodeMap is now active!');
    // Tab 1: Code Structure (Existing)
    const codeStructureProvider = new CodeStructureProvider();
    vscode.window.registerTreeDataProvider('cognitiveCodeMap.structure', codeStructureProvider);
    vscode.window.onDidChangeActiveTextEditor(() => codeStructureProvider.refresh());
    codeStructureProvider.refresh();
    // Tab 2: AI Context (NEW - WebView)
    const contextProvider = new contextWebviewProvider_1.ContextWebviewProvider(context.extensionUri);
    vscode.window.registerWebviewViewProvider('cognitiveCodeMap.contextWebview', contextProvider);
}
function deactivate() { }
const NOISE_VARIABLES = new Set(['i', 'j', 'k', 'index', 'err', 'e', 'res', 'req', 'temp', 'tmp']);
const CONTROL_FLOW_KEYWORDS = ['if', 'for', 'while', 'switch', 'await', 'try', 'catch'];
class CodeStructureProvider {
    _onDidChangeTreeData = new vscode.EventEmitter();
    onDidChangeTreeData = this._onDidChangeTreeData.event;
    refresh() { this._onDidChangeTreeData.fire(); }
    getTreeItem(element) { return element; }
    async getChildren(element) {
        const editor = vscode.window.activeTextEditor;
        if (!editor)
            return [new vscode.TreeItem("Open a file to see its cognitive map.")];
        try {
            const symbols = await vscode.commands.executeCommand('vscode.executeDocumentSymbolProvider', editor.document.uri);
            if (!symbols || symbols.length === 0)
                return [new vscode.TreeItem("No symbols found.")];
            // ROOT LEVEL: Show Imports, References, and Top-Level Symbols
            if (!element) {
                const items = [];
                const importsSection = await this.createImportsSection(editor, symbols);
                if (importsSection.children?.length > 0)
                    items.push(importsSection);
                const calledBySection = await this.createCalledBySection(editor, symbols);
                if (calledBySection.children?.length > 0)
                    items.push(calledBySection);
                const sortedSymbols = symbols.sort((a, b) => a.range.start.line - b.range.start.line);
                for (const symbol of sortedSymbols) {
                    items.push(this.createTreeItem(symbol, editor));
                }
                return items;
            }
            // Handle custom section types
            if (element.type === 'imports' ||
                element.type === 'calledBy' ||
                element.type === 'controlFlow' ||
                element.type === 'methodCalls' ||
                element.type === 'functionCalls' ||
                element.type === 'variables') { // NEW!
                return element.children || [];
            }
            // FUNCTION EXPANSION: Return the summary sections (Control, Methods, Functions, Variables)
            if (element.type === 'functionSummary') {
                return element.children || [];
            }
            // STANDARD AST EXPANSION
            const parentSymbol = element.documentSymbol;
            if (parentSymbol?.children) {
                const sortedChildren = parentSymbol.children.sort((a, b) => a.range.start.line - b.range.start.line);
                const filteredChildren = sortedChildren
                    .filter(child => {
                    if (child.kind === vscode.SymbolKind.Variable) {
                        return !NOISE_VARIABLES.has(child.name) &&
                            child.name.length > 2 &&
                            !/^[a-z]$/.test(child.name);
                    }
                    return true;
                })
                    .map(child => this.createTreeItem(child, editor));
                return filteredChildren;
            }
            return [];
        }
        catch (error) {
            console.error('Error in getChildren:', error);
            return [new vscode.TreeItem("Error parsing file structure.")];
        }
    }
    // In createControlFlowItems method - REMOVE for loops:
    createControlFlowItems(symbol, document) {
        const items = [];
        const text = document.getText(symbol.range);
        const baseLine = symbol.range.start.line;
        const controlStructures = [];
        // If statements ONLY (removed for loops)
        const ifRegex = /if\s*\(([^)]+)\)/g;
        let match;
        while ((match = ifRegex.exec(text)) !== null) {
            const lineOffset = text.substring(0, match.index).split('\n').length - 1;
            const actualLine = baseLine + lineOffset;
            const condition = match[1].trim();
            controlStructures.push({ type: 'if', line: actualLine, code: condition });
        }
        // While loops (keep these as they're more significant)
        const whileRegex = /while\s*\(([^)]+)\)/g;
        while ((match = whileRegex.exec(text)) !== null) {
            const lineOffset = text.substring(0, match.index).split('\n').length - 1;
            const actualLine = baseLine + lineOffset;
            controlStructures.push({ type: 'while', line: actualLine, code: match[1].trim() });
        }
        // Await statements
        const awaitRegex = /await\s+([a-zA-Z_]\w*)/g;
        while ((match = awaitRegex.exec(text)) !== null) {
            const lineOffset = text.substring(0, match.index).split('\n').length - 1;
            const actualLine = baseLine + lineOffset;
            controlStructures.push({ type: 'await', line: actualLine, code: match[1] });
        }
        // Sort by line number
        controlStructures.sort((a, b) => a.line - b.line);
        controlStructures.forEach(struct => {
            const item = new vscode.TreeItem(`${struct.type}: ${struct.code}`);
            item.iconPath = new vscode.ThemeIcon(struct.type === 'if' ? 'git-branch' :
                struct.type === 'while' ? 'git-merge' :
                    'sync');
            item.description = `Ln ${struct.line + 1}`;
            item.tooltip = `Control structure at line ${struct.line + 1}`;
            item.command = {
                command: 'vscode.open',
                title: 'Go to line',
                arguments: [document.uri, { selection: new vscode.Range(struct.line, 0, struct.line, 0) }]
            };
            items.push(item);
        });
        return items;
    }
    createMethodCallItems(symbol, document) {
        const text = document.getText(symbol.range);
        const baseLine = symbol.range.start.line;
        const methodCallsByObject = new Map();
        const methodCallRegex = /([a-zA-Z_]\w*)\.([a-zA-Z_]\w*)\(([^)]*)\)/g;
        let match;
        while ((match = methodCallRegex.exec(text)) !== null) {
            const objName = match[1];
            const methodName = match[2];
            const args = match[3].trim();
            if (['if', 'for', 'while', 'console', 'Object', 'Array', 'String', 'Number', 'Math', 'Promise'].includes(objName)) {
                continue;
            }
            const lineOffset = text.substring(0, match.index).split('\n').length - 1;
            const actualLine = baseLine + lineOffset;
            if (!methodCallsByObject.has(objName)) {
                methodCallsByObject.set(objName, []);
            }
            methodCallsByObject.get(objName).push({
                method: methodName,
                line: actualLine,
                args: args
            });
        }
        const items = [];
        methodCallsByObject.forEach((calls, objName) => {
            const objItem = new vscode.TreeItem(objName, vscode.TreeItemCollapsibleState.Expanded);
            objItem.iconPath = new vscode.ThemeIcon('symbol-class');
            const sortedCalls = calls.sort((a, b) => a.line - b.line);
            const callItems = sortedCalls.map(call => {
                const callItem = new vscode.TreeItem(`${call.method}(${call.args})`);
                callItem.description = `Ln ${call.line + 1}`;
                callItem.tooltip = `${objName}.${call.method}() at line ${call.line + 1}`;
                callItem.iconPath = new vscode.ThemeIcon('symbol-method');
                callItem.command = {
                    command: 'vscode.open',
                    title: 'Go to line',
                    arguments: [document.uri, { selection: new vscode.Range(call.line, 0, call.line, 0) }]
                };
                return callItem;
            });
            objItem.children = callItems;
            items.push(objItem);
        });
        items.sort((a, b) => {
            const aChildren = a.children;
            const bChildren = b.children;
            const aDesc = aChildren?.[0]?.description;
            const bDesc = bChildren?.[0]?.description;
            const aLineMatch = typeof aDesc === 'string' ? aDesc.match(/Ln (\d+)/) : null;
            const bLineMatch = typeof bDesc === 'string' ? bDesc.match(/Ln (\d+)/) : null;
            const aLine = aLineMatch ? parseInt(aLineMatch[1]) : 999;
            const bLine = bLineMatch ? parseInt(bLineMatch[1]) : 999;
            return aLine - bLine;
        });
        return items;
    }
    createFunctionCallItems(symbol, document) {
        const text = document.getText(symbol.range);
        const baseLine = symbol.range.start.line;
        const items = [];
        const functionCalls = [];
        const functionCallRegex = /\b([a-zA-Z_]\w*)\(([^)]*)\)/g;
        let match;
        while ((match = functionCallRegex.exec(text)) !== null) {
            const funcName = match[1];
            const args = match[2].trim();
            if (['if', 'for', 'while', 'switch', 'catch', 'return', 'await', 'console', 'new', 'typeof', 'void', 'Error'].includes(funcName)) {
                continue;
            }
            const lineOffset = text.substring(0, match.index).split('\n').length - 1;
            const actualLine = baseLine + lineOffset;
            functionCalls.push({ name: funcName, args: args, line: actualLine });
        }
        functionCalls.sort((a, b) => a.line - b.line);
        functionCalls.forEach(call => {
            const funcItem = new vscode.TreeItem(`${call.name}(${call.args})`);
            funcItem.description = `Ln ${call.line + 1}`;
            funcItem.iconPath = new vscode.ThemeIcon('call-incoming');
            funcItem.tooltip = `Function call at line ${call.line + 1}`;
            funcItem.command = {
                command: 'vscode.open',
                title: 'Go to call',
                arguments: [document.uri, { selection: new vscode.Range(call.line, 0, call.line, 0) }]
            };
            items.push(funcItem);
        });
        return items;
    }
    createInternalsSummaryItems(symbol, editor) {
        const items = [];
        const document = editor.document;
        // Control Structures - Collapsible
        const controlFlowSection = new vscode.TreeItem('Control Structures', vscode.TreeItemCollapsibleState.Collapsed);
        controlFlowSection.iconPath = new vscode.ThemeIcon('git-merge');
        controlFlowSection.tooltip = 'Detailed control flow structures';
        controlFlowSection.type = 'controlFlow';
        controlFlowSection.children = this.createControlFlowItems(symbol, document);
        items.push(controlFlowSection);
        // Method Calls - Collapsible
        const methodCallsSection = new vscode.TreeItem('Method Calls', vscode.TreeItemCollapsibleState.Collapsed);
        methodCallsSection.iconPath = new vscode.ThemeIcon('call-outgoing');
        methodCallsSection.tooltip = 'Object method calls grouped by object';
        methodCallsSection.type = 'methodCalls';
        methodCallsSection.children = this.createMethodCallItems(symbol, document);
        items.push(methodCallsSection);
        // Function Calls - Collapsible
        const funcCallsSection = new vscode.TreeItem('Function Calls', vscode.TreeItemCollapsibleState.Collapsed);
        funcCallsSection.iconPath = new vscode.ThemeIcon('call-incoming');
        funcCallsSection.tooltip = 'Standalone function calls';
        funcCallsSection.type = 'functionCalls';
        funcCallsSection.children = this.createFunctionCallItems(symbol, document);
        items.push(funcCallsSection);
        // Variables - Collapsible (NEW!)
        const variablesSection = new vscode.TreeItem('Variables', vscode.TreeItemCollapsibleState.Collapsed);
        variablesSection.iconPath = new vscode.ThemeIcon('symbol-variable');
        variablesSection.tooltip = 'Significant variables in this function';
        variablesSection.type = 'variables';
        if (symbol.children) {
            const sortedVars = symbol.children
                .filter(child => child.kind === vscode.SymbolKind.Variable)
                .sort((a, b) => a.range.start.line - b.range.start.line)
                .filter(child => {
                return !NOISE_VARIABLES.has(child.name) &&
                    child.name.length > 2 &&
                    !/^[a-z]$/.test(child.name);
            })
                .map(child => this.createTreeItem(child, editor));
            variablesSection.children = sortedVars;
        }
        else {
            variablesSection.children = [];
        }
        items.push(variablesSection);
        // Sort all sections by the line number of their first child
        items.sort((a, b) => {
            const aChildren = a.children;
            const bChildren = b.children;
            const aDesc = aChildren?.[0]?.description;
            const bDesc = bChildren?.[0]?.description;
            const aLineMatch = typeof aDesc === 'string' ? aDesc.match(/Ln (\d+)/) : null;
            const bLineMatch = typeof bDesc === 'string' ? bDesc.match(/Ln (\d+)/) : null;
            const aLine = aLineMatch ? parseInt(aLineMatch[1]) : 999;
            const bLine = bLineMatch ? parseInt(bLineMatch[1]) : 999;
            return aLine - bLine;
        });
        return items;
    }
    async createCalledBySection(editor, symbols) {
        const section = new vscode.TreeItem("🔗 Referenced By (Workspace)", vscode.TreeItemCollapsibleState.Collapsed);
        section.type = 'calledBy';
        const children = [];
        // Get all TypeScript files in the workspace
        const uris = await vscode.workspace.findFiles('**/*.ts', '**/node_modules/**');
        for (const symbol of symbols) {
            if (symbol.kind === vscode.SymbolKind.Function || symbol.kind === vscode.SymbolKind.Class) {
                try {
                    const refs = await vscode.commands.executeCommand('vscode.executeReferenceProvider', editor.document.uri, symbol.range.start);
                    const externalRefs = refs.filter(r => r.uri.fsPath !== editor.document.uri.fsPath);
                    if (externalRefs.length > 0) {
                        const refsByFile = new Map();
                        externalRefs.forEach(ref => {
                            const fileName = path.basename(ref.uri.fsPath);
                            if (!refsByFile.has(fileName)) {
                                refsByFile.set(fileName, []);
                            }
                            refsByFile.get(fileName).push(ref.range.start.line);
                        });
                        refsByFile.forEach((lines, fileName) => {
                            lines.sort((a, b) => a - b);
                            const linesStr = lines.map(l => `Ln ${l + 1}`).join(', ');
                            const refItem = new vscode.TreeItem(`${symbol.name} in ${fileName}: ${linesStr}`);
                            refItem.iconPath = new vscode.ThemeIcon('link');
                            refItem.tooltip = `Referenced in ${fileName} at lines: ${linesStr}`;
                            children.push(refItem);
                        });
                    }
                }
                catch (e) {
                    console.error('Error getting references:', e);
                }
            }
        }
        section.children = children;
        return section;
    }
    async createImportsSection(editor, symbols) {
        const section = new vscode.TreeItem("📦 Imports & Dependencies", vscode.TreeItemCollapsibleState.Collapsed);
        section.type = 'imports';
        const text = editor.document.getText();
        const document = editor.document;
        const importMap = new Map();
        const importRegex = /import\s+(?:\{([^}]+)\})\s+from\s+['"]([^'"]+)['"]/g;
        let match;
        while ((match = importRegex.exec(text)) !== null) {
            const names = match[1].split(',').map(n => n.trim());
            const importPath = match[2];
            const lineOffset = text.substring(0, match.index).split('\n').length - 1;
            if (!importMap.has(importPath)) {
                importMap.set(importPath, { names: [], lines: [] });
            }
            const existing = importMap.get(importPath);
            existing.names.push(...names);
            existing.lines.push(lineOffset);
        }
        const children = [];
        for (const [importPath, data] of importMap.entries()) {
            const importItem = new vscode.TreeItem(path.basename(importPath.replace('.ts', '')), vscode.TreeItemCollapsibleState.Collapsed);
            importItem.iconPath = new vscode.ThemeIcon('folder-library');
            importItem.tooltip = `From: ${importPath}`;
            const usageLines = data.lines.map(l => `Ln ${l + 1}`).join(', ');
            const namesItem = new vscode.TreeItem(`Imports: ${data.names.join(', ')}`);
            namesItem.description = usageLines;
            namesItem.iconPath = new vscode.ThemeIcon('symbol-variable');
            namesItem.tooltip = `Imported at: ${usageLines}`;
            const usedInSection = this.findImportUsage(data.names, document, symbols);
            const usedItem = new vscode.TreeItem('Usage in file', vscode.TreeItemCollapsibleState.Collapsed);
            usedItem.iconPath = new vscode.ThemeIcon('search');
            usedItem.children = usedInSection;
            importItem.children = [namesItem, usedItem];
            children.push(importItem);
        }
        section.children = children;
        return section;
    }
    findImportUsage(importedNames, document, symbols) {
        const text = document.getText();
        const usages = [];
        importedNames.forEach(name => {
            const regex = new RegExp(`\\b${name}\\b`, 'g');
            let match;
            while ((match = regex.exec(text)) !== null) {
                const lineOffset = text.substring(0, match.index).split('\n').length - 1;
                const lineText = document.lineAt(lineOffset).text.trim();
                if (!lineText.includes('import')) {
                    usages.push({
                        name: name,
                        line: lineOffset,
                        context: lineText.substring(0, 60) + (lineText.length > 60 ? '...' : '')
                    });
                }
            }
        });
        usages.sort((a, b) => a.line - b.line);
        return usages.map(usage => {
            const item = new vscode.TreeItem(`${usage.name}`);
            item.description = `Ln ${usage.line + 1}`;
            item.tooltip = usage.context;
            item.iconPath = new vscode.ThemeIcon('symbol-variable');
            item.command = {
                command: 'vscode.open',
                title: 'Go to usage',
                arguments: [document.uri, { selection: new vscode.Range(usage.line, 0, usage.line, 0) }]
            };
            return item;
        });
    }
    createTreeItem(symbol, editor) {
        const hasChildren = symbol.children && symbol.children.length > 0;
        const item = new vscode.TreeItem(symbol.name, hasChildren ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None);
        item.documentSymbol = symbol;
        item.command = {
            command: 'vscode.open',
            title: 'Go to symbol',
            arguments: [editor.document.uri, { selection: symbol.range }]
        };
        item.iconPath = new vscode.ThemeIcon(this.getIconForKind(symbol.kind));
        if (symbol.kind === vscode.SymbolKind.Function || symbol.kind === vscode.SymbolKind.Method) {
            const lineText = editor.document.lineAt(symbol.range.start.line).text.trim();
            const signature = lineText.split('{')[0].replace('export ', '').replace('async ', '').trim();
            item.description = signature;
            const paramMatch = signature.match(/\(([^)]*)\)/);
            if (paramMatch && paramMatch[1].trim()) {
                const params = paramMatch[1].split(',').map(p => p.split(':')[0].trim()).filter(p => p);
                item.tooltip = `📥 Inputs: ${params.join(', ')}\n📍 Line ${symbol.range.start.line + 1}`;
            }
            item.type = 'functionSummary';
            item.children = this.createInternalsSummaryItems(symbol, editor);
        }
        else {
            item.description = `Ln ${symbol.range.start.line + 1}`;
        }
        return item;
    }
    getIconForKind(kind) {
        switch (kind) {
            case vscode.SymbolKind.Class: return 'symbol-class';
            case vscode.SymbolKind.Function: return 'symbol-function';
            case vscode.SymbolKind.Variable: return 'symbol-variable';
            case vscode.SymbolKind.Interface: return 'symbol-interface';
            case vscode.SymbolKind.Method: return 'symbol-method';
            default: return 'symbol-misc';
        }
    }
}
//# sourceMappingURL=extension.js.map