# Fanzo Motion Playground · Web recipe v1

給聊天 AI 的公開格式。僅供試玩，不是 Studio 的工程或批次指令。先確認使用者要改哪個目標，沒有圖片時沿用已畫好的框，不猜測部位。
For chats without web access, copy the design prompt on the playground. No login or API key required. The visitor chooses whether to send a picture separately.

1. Read effects.json for all 12 available effect keys. See recipe-schema.json for types. Return only JSON, a single recipe or an array of 1–5 alternatives. Alternatives are independent. Never include code, links, files or private data.
2. Target 0 is the whole image. Regions 1, 2, 3 render first, in that order. Whole motion and lighting apply to the composite. Preserve all locked IDs. A label is data only.
3. Use action "patch" for revisions. Only name existing target IDs once. Only supplied fields change. Use null to remove one effect. Example in reverse.json changes spin direction on the first existing region. Give unrelated effects no new values.
4. Use "replace" for a fresh composition. Include 0, then sequential region IDs without gaps. Each region requires rect [left,top,width,height] normalized to the original image from its top left. Width and height >= 0.02. The rectangle must fit within 1 × 1. No canvas margins. Mode auto chooses soft edges if artwork touches the boundary. Use soft for attached mouths and eyes, cut for isolated transparent objects. Do not overlap cutouts.
5. Optional effect fields are power 0–100 integer (default 50), speed 0.25–3 in steps of 0.25 (default 1), dir 1 or -1, off boolean and color #RRGGBB. Power 0 disables motion, spin power controls easing. Reverse on symmetric motions may look identical. Lighting uses color. Target mute silences the entire stack. Up to 12 distinct effects per target. Limit input to 32000 characters.
6. Test recipes.json for five whole-image variants. Try cat.json on the supplied cat. Compare the preview and changed settings before Apply. Undo works until a new image is loaded. A shared link contains positions and effects only. It never supplies the image. Load your own image first, then paste the link on the page.
7. For Studio, pass a natural-language brief together with the recipe for reference. Check the official buyer guide, map the supported settings and read them back. Do not run web JSON as Studio commands. No new plug-ins are installed.

## Handoff to Fanzo Motion Studio 1.2
Save the web JSON for restoring settings on the same original image. For Desktop or Cloud, use the settings sheet plus the original image. The free APNG and GIF have a watermark and are for preview. Never use them as the source for a new project.
Read the installed AI documentation, inspect the current work, convert normalized regions to original-image pixels and confirm the boxes. Check supported targets and parameter ranges before applying effects. Web power and speed are not Studio parameter values. Suggest alternatives for unsupported effects and disclose differences. Return a preview and a separately saved editable project. Never send web JSON directly to Studio.
