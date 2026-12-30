# 0004 · Retain Lexical and expand the post editor

Existing website posts persist Lexical JSON, including named media, banner and code blocks. The starter renders these through custom React converters and the built-in list, quote, table and text converters. Revisions and drafts can contain earlier node shapes.

Retain Lexical. Tiptap and BlockNote would require mapping the stored tree, history, custom block fields, upload references and rendering to another schema. No demonstrated requirement currently justifies that conversion. Revisit if accessibility or editing requirements cannot be met by the installed features.

Keep the existing paragraph, link, inline style and heading support. Register lists, indentation, alignment, quotes, inline code, strikethrough and tables on post bodies only. Preserve the fixed and selection toolbars and use the existing media block so saved media stays relational. Avoid enabling complex document nodes inside captions.

Regenerate the website types and admin import map after changing features. Verify old documents, nested content, table cells, uploaded media, autosave, preview, revision restore and keyboard navigation before considering the editor ready.
