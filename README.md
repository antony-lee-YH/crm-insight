<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This project is a frontend application that interacts directly with the Gemini API. Your API key is securely managed by the environment, either through a local `.env` file or directly by the AI Studio platform.

View your app in AI Studio: https://ai.studio/apps/drive/1IGe5VkiAjNbeUPtUiMiPuKyalmlvp0dD

## Run Locally

**Prerequisites:**
*   Node.js
*   A Gemini API Key.

### 1. Get Your API Key

*   Go to [Google AI Studio](https://makersuite.google.com/app/apikey) and click **Create API key**.

### 2. Configure Environment Variables

1.  In the project's root directory, create a new file named `.env`.
2.  Add the following line to the `.env` file, replacing `your-api-key` with the key you just obtained:

    ```
    # Your Gemini API Key
    API_KEY="your-api-key"
    ```
    *The local development server is configured to load this variable.*

### 3. Install and Run the App

1.  **Install dependencies:**
    ```bash
    npm install
    ```
2.  **Run the app:**
    This command will start the frontend Vite development server.
    ```bash
    npm run dev
    ```
3. **Build the app:**
   Using Dev:
   ```bash
   npm run build:dev
   ```
   Using Prod:
   ```bash
   npm run build:prod
   ```

Your application should now be running at `http://localhost:5173` (or another port specified by Vite).