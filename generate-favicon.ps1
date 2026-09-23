Add-Type -AssemblyName System.Drawing

function New-Bitmap([int]$size) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g   = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

    # Background: rounded rect slate-900 (#0f172a)
    $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 15, 23, 42))
    $radius  = [int]($size * 0.22)
    $gp      = New-Object System.Drawing.Drawing2D.GraphicsPath
    $gp.AddArc(0,              0,              $radius*2, $radius*2, 180, 90)
    $gp.AddArc($size-$radius*2, 0,             $radius*2, $radius*2, 270, 90)
    $gp.AddArc($size-$radius*2, $size-$radius*2, $radius*2, $radius*2, 0, 90)
    $gp.AddArc(0,              $size-$radius*2, $radius*2, $radius*2, 90, 90)
    $gp.CloseFigure()
    $g.FillPath($bgBrush, $gp)

    # Lightning bolt: sky-400 (#38bdf8)
    # Original SVG path on 24x24 viewBox: M13 2 L3 14 H12 L11 22 L21 10 H12 Z
    $sc = $size / 24.0
    $pts = [System.Drawing.PointF[]] @(
        [System.Drawing.PointF]::new(13*$sc, 2*$sc),
        [System.Drawing.PointF]::new(3*$sc,  14*$sc),
        [System.Drawing.PointF]::new(12*$sc, 14*$sc),
        [System.Drawing.PointF]::new(11*$sc, 22*$sc),
        [System.Drawing.PointF]::new(21*$sc, 10*$sc),
        [System.Drawing.PointF]::new(12*$sc, 10*$sc)
    )
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 56, 189, 248), [float]($size * 0.075))
    $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap   = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawPolygon($pen, $pts)

    # Dot: emerald-500 (#10b981) top-right corner
    $dotR  = [float]($size * 0.13)
    $dotCx = [float]($size * 0.835)
    $dotCy = [float]($size * 0.155)
    $dotBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 16, 185, 129))
    $g.FillEllipse($dotBrush, $dotCx - $dotR, $dotCy - $dotR, $dotR*2, $dotR*2)

    $g.Dispose()
    return $bmp
}

$outDir = 'C:\IT Journey\Project Joki\Sicekel\Sicekel_WebApp\public'

$bmp32 = New-Bitmap 32
$bmp16 = New-Bitmap 16

# Save reference PNGs
$bmp32.Save([System.IO.Path]::Combine($outDir, 'favicon-32x32.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$bmp16.Save([System.IO.Path]::Combine($outDir, 'favicon-16x16.png'), [System.Drawing.Imaging.ImageFormat]::Png)
Write-Host 'PNG files saved'

function Get-PngBytes($bmp) {
    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    return $ms.ToArray()
}

$png32 = Get-PngBytes $bmp32
$png16 = Get-PngBytes $bmp16

# Build ICO: ICONDIR (6 bytes) + 2 x ICONDIRENTRY (16 bytes each) + image data
$headerSize = 6
$entrySize  = 16
$numImages  = 2
$dataOffset = $headerSize + $entrySize * $numImages

[System.Collections.Generic.List[byte]]$ico = New-Object 'System.Collections.Generic.List[byte]'

# ICONDIR
$ico.AddRange([byte[]](0,0, 1,0, $numImages,0))

# Entry 32x32
$ico.Add([byte]32); $ico.Add([byte]32); $ico.Add([byte]0); $ico.Add([byte]0)
$ico.AddRange([System.BitConverter]::GetBytes([uint16]1))
$ico.AddRange([System.BitConverter]::GetBytes([uint16]32))
$ico.AddRange([System.BitConverter]::GetBytes([uint32]$png32.Length))
$ico.AddRange([System.BitConverter]::GetBytes([uint32]$dataOffset))

# Entry 16x16
$offset16 = $dataOffset + $png32.Length
$ico.Add([byte]16); $ico.Add([byte]16); $ico.Add([byte]0); $ico.Add([byte]0)
$ico.AddRange([System.BitConverter]::GetBytes([uint16]1))
$ico.AddRange([System.BitConverter]::GetBytes([uint16]32))
$ico.AddRange([System.BitConverter]::GetBytes([uint32]$png16.Length))
$ico.AddRange([System.BitConverter]::GetBytes([uint32]$offset16))

# Image data
$ico.AddRange([byte[]]$png32)
$ico.AddRange([byte[]]$png16)

$icoPath = [System.IO.Path]::Combine($outDir, 'favicon.ico')
[System.IO.File]::WriteAllBytes($icoPath, $ico.ToArray())
Write-Host "favicon.ico written -> $icoPath"

$bmp32.Dispose()
$bmp16.Dispose()
