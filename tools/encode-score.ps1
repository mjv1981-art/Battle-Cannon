param([Parameter(Mandatory)] [string] $Wave, [Parameter(Mandatory)] [string] $Track)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Storage.StorageFolder, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Media.Transcoding.MediaTranscoder, Windows.Media.Transcoding, ContentType=WindowsRuntime]
$null = [Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media.MediaProperties, ContentType=WindowsRuntime]
$extensions = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1
}
function Read-Operation($operation, [type]$resultType) {
  $method = $extensions | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
  return $method.MakeGenericMethod($resultType).Invoke($null,@($operation)).GetAwaiter().GetResult()
}
$source = Read-Operation ([Windows.Storage.StorageFile]::GetFileFromPathAsync($Wave)) ([Windows.Storage.StorageFile])
$folder = Read-Operation ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync([IO.Path]::GetDirectoryName($Track))) ([Windows.Storage.StorageFolder])
$target = Read-Operation ($folder.CreateFileAsync([IO.Path]::GetFileName($Track),'ReplaceExisting')) ([Windows.Storage.StorageFile])
$profile = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateM4a('High')
$profile.Audio.Bitrate = 224000
$profile.Audio.SampleRate = 44100
$transcoder = New-Object Windows.Media.Transcoding.MediaTranscoder
$prepared = Read-Operation ($transcoder.PrepareFileTranscodeAsync($source, $target, $profile)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
if (!$prepared.CanTranscode) { throw "Cannot encode soundtrack: $($prepared.FailureReason)" }
$method = $extensions | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' } | Select-Object -First 1
$method.MakeGenericMethod([double]).Invoke($null,@($prepared.TranscodeAsync())).GetAwaiter().GetResult()
