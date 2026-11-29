# Bundled ConPTY

`x64/conpty.dll` and `x64/OpenConsole.exe` from the NuGet package
[Microsoft.Windows.Console.ConPTY](https://www.nuget.org/packages/Microsoft.Windows.Console.ConPTY)
1.25.261109001 (MIT, see `LICENSE`), embedded in `terminux.exe` by `src/conpty.rs`.

The inbox ConPTY of Windows drops sequences newer hosts forward (e.g. `OSC 111`, so a
background set by an app with `OSC 11` stayed after it exited).

Update: download `https://api.nuget.org/v3-flatcontainer/microsoft.windows.console.conpty/<ver>/microsoft.windows.console.conpty.<ver>.nupkg`,
extract `runtimes/win-x64/native/conpty.dll` and `build/native/runtimes/x64/OpenConsole.exe`
here, and bump `VERSION` in `src/conpty.rs`.
