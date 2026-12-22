# DataAutopsy

Classification diagnostics · by Mudassir Abbas

Upload a classification CSV with actual and predicted labels. Add a period column with baseline or current to compare two windows. Other columns are features except id. Use simple text category labels or numbers. Try GhostDataset's export. The sample has four mistakes in six current predictions.

Error rates are descriptive. Each class uses one-versus-rest precision, recall and F1. Undefined metrics show a dash. Shift is half the sum of absolute differences in group frequencies. Numeric features with more than ten values split at the pooled median. Non-numeric features with over 60 categories are skipped. Sparse slices can be misleading. Adjust the minimum count before drawing conclusions. The first 100 mistakes, six feature columns and 60 highest-rate slices are retained for inspection. Exclude personal identifiers before uploading.

## Launch

Use Node.js 24 or newer. No package downloads are required. Extract the folder first. On Windows double-click **Start.cmd**, or run `node server.mjs` from this folder and open [the workspace](http://127.0.0.1:4315). Stop with Ctrl+C. Change the PORT environment variable when launching manually to pick another port.

## Verification and internals

Run `node --test test.mjs`. The suite checks the engine, a real HTTP round trip, local origin controls and storage behavior. The front end is in index.html, style.css and ui.js. The server calls run(input) in engine.mjs. See the sample object in test.mjs for a request. POST /api/run accepts JSON up to 8 MiB, with the X-Session value from the local page. Responses provide a title and project-specific fields.

Responses are retained locally in .data/history.sqlite in plain text. History can open or delete any of the latest 60 saved results. GET /api/history lists results, GET or DELETE /api/history/{id} opens or removes one. Send save=false as a JSON boolean to skip persistence. Keep the data folder private. This single-user tool listens on loopback. Do not expose it through a public tunnel or share the session token.
