# Vercel control-plane reads only. Raw responses stay in memory; no env, logs or secrets exported.
$ErrorActionPreference='Stop'
$scopeName='yoca-souleymane-s-projects'
$expectedTeam='team_f8eup9TubcHKCbP7dlKhD4sz'
$recordDirectory=Join-Path $PSScriptRoot '../mesures'
function Read-VercelJson([string[]]$Arguments) {
  $raw=& vercel.cmd @Arguments 2>$null
  $commandExit=$LASTEXITCODE
  if($commandExit -ne 0){return @{ok=$false;exitCode=$commandExit}}
  try{return @{ok=$true;data=(($raw|Out-String)|ConvertFrom-Json)}}catch{return @{ok=$false;exitCode=$commandExit;parseFailed=$true}}
}
$records=@()
foreach($projectName in @('saas-febaco','saas-fevoco','coc-managment')){
  $record=[ordered]@{observedAtUtc=[DateTime]::UtcNow.ToString('o');scope=$scopeName;requestedProject=$projectName;reference="vercel project inspect $projectName --json --scope $scopeName --non-interactive"}
  $projectResult=Read-VercelJson @('project','inspect',$projectName,'--json','--scope',$scopeName,'--non-interactive')
  if(!$projectResult.ok){$record.result='PROJECT_UNAVAILABLE';$record.exitCode=$projectResult.exitCode;$records+=[pscustomobject]$record;continue}
  $project=$projectResult.data
  if($project.name -ne $projectName -or $project.accountId -ne $expectedTeam){$record.result='CONTEXT_MISMATCH_OR_INCOMPLETE';$records+=[pscustomobject]$record;continue}
  $record.project=[ordered]@{id=$project.id;name=$project.name;teamId=$project.accountId}
  $production=$project.targets.production
  if(!$production -or $production.id -notmatch '^dpl_[A-Za-z0-9]+$'){$record.result='PRODUCTION_TARGET_UNAVAILABLE';$records+=[pscustomobject]$record;continue}
  $deploymentResult=Read-VercelJson @('inspect',$production.id,'--json','--scope',$scopeName,'--non-interactive')
  if(!$deploymentResult.ok){$record.result='DEPLOYMENT_UNAVAILABLE';$records+=[pscustomobject]$record;continue}
  $deployment=$deploymentResult.data
  $record.deployment=[ordered]@{id=$deployment.id;projectId=$deployment.projectId;url=$deployment.url;environment=$deployment.target;state=$deployment.readyState;created=$deployment.created;ready=$deployment.ready;gitSha=$deployment.meta.githubCommitSha;gitBranch=$deployment.meta.githubCommitRef;aliases=@($deployment.alias)}
  $aliases=@($deployment.alias | Where-Object { $_ -is [string] -and $_ -match '^[A-Za-z0-9.-]+$' })
  if($aliases.Count -eq 0){$aliases=@($production.alias | Where-Object { $_ -is [string] -and $_ -match '^[A-Za-z0-9.-]+$' })}
  if($aliases.Count -gt 0){
    $aliasName=$aliases[0]
    $aliasResult=Read-VercelJson @('inspect',"https://$aliasName",'--json','--scope',$scopeName,'--non-interactive')
    $record.aliasCheck=[ordered]@{alias=$aliasName;verified=$aliasResult.ok;sameDeployment=($aliasResult.ok -and $aliasResult.data.id -eq $deployment.id);deploymentId=$(if($aliasResult.ok){$aliasResult.data.id}else{$null})}
  }
  $record.result='METADATA_READ'
  $record.completedAtUtc=[DateTime]::UtcNow.ToString('o')
  $records+=[pscustomobject]$record
}
$final=[ordered]@{recordedAtUtc=[DateTime]::UtcNow.ToString('o');observation='passive control-plane metadata';applicationHttpRequests=0;cpuMetricQueries=0;logsQueried=$false;mutations=0;records=$records}
$final|ConvertTo-Json -Depth 12|Set-Content -LiteralPath (Join-Path $recordDirectory 'production-27.json') -Encoding utf8
$final|ConvertTo-Json -Depth 12
