# CognitiveCodeMap: A Cognitive Science-Driven VSCode Extension

**CognitiveCodeMap** is a proof-of-concept Visual Studio Code extension designed to reduce cognitive load and retrieval cost during software navigation tasks. Built for the CS 6795 term project, this tool transforms the IDE from a passive text editor into an active cognitive artifact.

Grounded in theories of Distributed Cognition, Cognitive Offloading, and Baddeley's Model of Working Memory, the extension externalizes both the structural hierarchy and the semantic context of a codebase, allowing developers to offload mental bookkeeping and focus on logical reasoning.

## Features

The extension features a dual-panel architecture:

### Tab 1: Code Structure (AST Parser)
Externalizes the structural and spatial relationships of the code to support the visuospatial sketchpad.
- **Hierarchical AST Parsing:** Dynamically maps classes, functions, and significant variables.
- **Cognitive Filtering:** Automatically hides "noise" variables (e.g., loop iterators) to prevent visual clutter.
- **Control Flow and Method Tracking:** Summarizes if/await structures and groups method calls by their parent objects.
- **Cross-File Dependencies:** Maps imports and tracks where specific functions are referenced across the workspace.

### Tab 2: AI Context (LLM Integration)
Externalizes the semantic "know-how" of the code to support the episodic buffer.
- **Structured Cognitive Summaries:** Uses the Groq API (llama-3.1-70b-versatile) to generate a 5-section Markdown report for any file.
- **Sections include:** General Summary, Key Logic, Architecture and Connections, Main Components, and How to Use.
- **Cognitive Trap Detection:** Explicitly flags hidden logic, side-effects, or complex state changes that increase working memory load.

## Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v16.0.0 or higher) and **npm**
- **Visual Studio Code** (latest version)

## Setup and Installation

### 1. Clone the Repository
git clone https://github.com/Darsh-Bhandari/Cognitive_Code_Editor.git
cd cognitivecodemap

### 2. Install Dependencies
Install the required npm packages, including the VSCode extension API and dotenv for environment variable management:
npm install

### 3. Configure the Groq API Key
The AI Context tab requires a Groq API key. 
1. Go to console.groq.com and create a free account.
2. Generate a new API Key.
3. In the root directory of this project (next to package.json), create a file named exactly `.env`.
4. Add your API key to the file in the following format (no quotes, no spaces around the equals sign):
GROQ_API_KEY=gsk_your_actual_api_key_here
5. **Important:** Ensure `.env` is listed in your `.gitignore` file so it is not committed to version control.

## Execution Instructions

### Running the Extension
1. Open the `cognitivecodemap` folder in Visual Studio Code.
2. Run 'npm run compile'
3. Press **F5** (or go to Run > Start Debugging). 
4. A new "Extension Development Host" window will open.
5. In the new window, go to **File > Open Folder** and open the included `mock-project` folder to test the tool against the sample e-commerce codebase.

### Using the Tool
Once the mock project is open, click the **Cognitive Map** icon in the far-left Activity Bar.

**Using Tab 1 (Code Structure):**
- Open `checkout.ts` in the editor.
- The sidebar will automatically populate with the file's AST.
- Expand `executeCheckout` to see the filtered variables, control structures, and grouped method calls.
- Click on any item to instantly navigate to that line in the editor.

**Using Tab 2 (AI Context):**
- Ensure you are focused on a code file (e.g., `checkout.ts`).
- Click the **Refresh/Generate** icon at the top right of the "AI Context" panel.
- Wait approximately 2 seconds for the Groq API to generate the 5-section cognitive summary.

## Project Structure

cognitivecodemap/
├── .env                  # Environment variables (API keys) - DO NOT COMMIT
── .gitignore            # Ignores node_modules, out/, and .env
├── package.json          # Extension manifest and dependencies
├── tsconfig.json         # TypeScript configuration
├── mock-project/         # Sample e-commerce codebase for testing
│   ├── cart.ts
│   ├── checkout.ts
│   ├── inventory.ts
│   ├── payment.ts
│   └── test.ts
└── src/
    ├── extension.ts      # Main entry point, registers providers
    ├── groqClient.ts     # Groq API client, system prompt, and parsing logic
    └── contextWebviewProvider.ts # WebView UI for rendering LLM Markdown

## Academic Context

**Research Question:** *How does an externalized code-structure representation impact working memory load and retrieval cost during a software development task when compared to on-demand information retrieval?*

**Evaluation:** The tool's efficacy was evaluated using a **GOMS (Goals, Operators, Methods, Selection rules)** cognitive walkthrough, demonstrating a significant reduction in physical, visual, and mental operators when navigating complex codebases.