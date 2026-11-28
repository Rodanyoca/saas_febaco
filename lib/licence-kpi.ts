export type LicenceKpiCounts = {total:number;hommes:number;femmes:number;actives:number;nonActives:number}
export function licenceKpiTotals(rows: (LicenceKpiCounts & {seasonId:string})[], season: string): LicenceKpiCounts {
  const totals:LicenceKpiCounts={total:0,hommes:0,femmes:0,actives:0,nonActives:0}
  for(const row of rows){
    if(season && row.seasonId!==season) continue
    for(const key of ["total","hommes","femmes","actives","nonActives"] as const) totals[key]+=row[key]
  }
  return totals
}
