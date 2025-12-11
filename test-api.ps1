# Test API Node.js dengan PHP Session Cookie
# Usage: .\test-api.ps1 [endpoint] [method] [phpsessid]
# Example: .\test-api.ps1 "/api/node/chat/rooms" "GET" "466916b3fe190463268099b66502b3e0"

param(
    [string]$Endpoint = "/api/node/chat/rooms",
    [string]$Method = "GET",
    [string]$PHPSESSID = "466916b3fe190463268099b66502b3e0"
)

$baseUri = "http://localhost:8080"
$uri = $baseUri + $Endpoint

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Testing API Endpoint" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Endpoint: $Endpoint" -ForegroundColor Yellow
Write-Host "Method  : $Method" -ForegroundColor Yellow
Write-Host "Session : $PHPSESSID" -ForegroundColor Yellow
Write-Host ""

# Setup session with cookie
$sessionCookie = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$cookie = New-Object System.Net.Cookie
$cookie.Name = "PHPSESSID"
$cookie.Value = $PHPSESSID
$cookie.Domain = "localhost"
$sessionCookie.Cookies.Add($baseUri, $cookie)

try {
    $response = Invoke-WebRequest -Uri $uri -WebSession $sessionCookie -Method $Method -UseBasicParsing
    Write-Host "✅ SUCCESS" -ForegroundColor Green
    Write-Host "Status Code: $($response.StatusCode)" -ForegroundColor Green
    Write-Host ""
    Write-Host "Response:" -ForegroundColor Cyan
    $response.Content | ConvertFrom-Json | ConvertTo-Json -Depth 10 | Write-Host
} catch {
    Write-Host "❌ FAILED" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host ""
        Write-Host "Response Body:" -ForegroundColor Yellow
        try {
            $responseBody | ConvertFrom-Json | ConvertTo-Json -Depth 10 | Write-Host
        } catch {
            Write-Host $responseBody
        }
    }
}
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
