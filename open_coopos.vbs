Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "C:\Users\ahasr\Coop_OS"

' 1. Check if server is already running on port 8000
Set objExec = WshShell.Exec("cmd /c netstat -ano | findstr :8000 | findstr LISTENING")
strOutput = ""
Do While Not objExec.StdOut.AtEndOfStream
    strOutput = strOutput & objExec.StdOut.ReadLine()
Loop

' 2. If not running, start Django server directly in background (hidden)
If InStr(strOutput, "LISTENING") = 0 Then
    WshShell.Run """C:\Users\ahasr\Coop_OS\venv\Scripts\python.exe"" ""C:\Users\ahasr\Coop_OS\manage.py"" runserver 127.0.0.1:8000 --noreload", 0, False
    WScript.Sleep 2500
End If

' 3. Open workstation in default browser
WshShell.Run "http://127.0.0.1:8000/"
Set WshShell = Nothing
