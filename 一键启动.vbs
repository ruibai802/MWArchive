' MW Archive local launcher
' Double-click to start the Node server in the background and open the browser.
Option Explicit

Dim fso, shell, root
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

root = fso.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = root

' 0 = hidden window, False = do not wait
shell.Run "node server.js --open", 0, False
