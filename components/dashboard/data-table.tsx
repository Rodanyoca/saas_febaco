"use client"

import { useId, useMemo, useState } from "react"
import { filterTableRows, tablePage } from "@/lib/data-table-view"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { formatDateField } from "@/lib/date-format"

export interface Column<T> {
  key: keyof T | string
  header: string
  render?: (item: T) => React.ReactNode
  className?: string
}

export interface Filter {
  key: string
  label: string
  allLabel?: string
  options: { value: string; label: string }[]
}

interface DataTableProps<T> {
  showFilterLabels?: boolean
  toolbarControls?: React.ReactNode
  searchableKeys?: Array<keyof T | string>
  data: T[]
  columns: Column<T>[]
  filters?: Filter[]
  searchPlaceholder?: string
  detailHref?: (item: T) => string
  onExportPDF?: () => void
  idKey?: keyof T | string
  tableClassName?: string
  actionsClassName?: string
  filterValues?: Record<string, string>
  onFilterValuesChange?: (next: Record<string, string>) => void
  renderActions?: (item: T) => React.ReactNode
  renderMobileCard?: (item: T) => React.ReactNode
  cardBreakpoint?: "md" | "xl"
}

function getValue<T extends object>(item: T, key: keyof T | string): unknown {
  return item[String(key) as keyof T]
}

export function getDataTableRowKey<T extends object>(item: T, idKey: keyof T | string, index: number): string | number {
  const value = getValue(item, idKey)
  return value === undefined || value === null || String(value).trim() === "" ? index : String(value)
}

export function DataTable<T extends object>({
  showFilterLabels = false,
  toolbarControls,
  searchableKeys,
  data,
  columns,
  filters = [],
  searchPlaceholder = "Rechercher...",
  detailHref,
  onExportPDF,
  idKey = "id" as keyof T,
  tableClassName,
  actionsClassName,
  filterValues: controlledFilterValues,
  onFilterValuesChange,
  renderActions,
  renderMobileCard,
  cardBreakpoint = "md",
}: DataTableProps<T>) {
  const [search, setSearch] = useState("")
  const toolbarId = useId()
  const [uncontrolledFilterValues, setUncontrolledFilterValues] = useState<Record<string, string>>({})
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const filterValues = controlledFilterValues ?? uncontrolledFilterValues

  const setFilterValues = (updater: (prev: Record<string, string>) => Record<string, string>) => {
    const prev = filterValues
    const next = updater(prev)
    if (onFilterValuesChange) {
      onFilterValuesChange(next)
      return
    }
    setUncontrolledFilterValues(next)
  }

  // Filter and search data
  const filteredData = useMemo(() => filterTableRows(data, search, filterValues, searchableKeys), [data, search, filterValues, searchableKeys])

  // Pagination
  const { page, totalPages, startIndex } = tablePage(currentPage, filteredData.length, pageSize)
  const paginatedData = filteredData.slice(startIndex, startIndex + pageSize)

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <div className={cn("flex flex-wrap gap-4", showFilterLabels ? "items-end" : "items-center")}>
        <div className="flex-1 min-w-[200px] max-w-md space-y-1.5">
          {showFilterLabels ? <label htmlFor={`${toolbarId}-search`} className="text-sm font-medium">Recherche</label> : null}
          <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id={`${toolbarId}-search`}
            type="search"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setCurrentPage(1)
            }}
            className="pl-9"
          />
          </div>
        </div>

        {toolbarControls}
        {filters.map((filter) => (
          <div key={filter.key} className="space-y-1.5">
          {showFilterLabels ? <label htmlFor={`${toolbarId}-${filter.key}`} className="text-sm font-medium">{filter.label}</label> : null}
          <Select
            value={filterValues[filter.key] || "all"}
            onValueChange={(value) => {
              setFilterValues((prev) => ({ ...prev, [filter.key]: value }))
              setCurrentPage(1)
            }}
          >
            <SelectTrigger id={`${toolbarId}-${filter.key}`} aria-label={filter.label} className={filter.allLabel ? "w-[220px]" : "w-[180px]"}>
              <SelectValue placeholder={filter.label} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{filter.allLabel || "Tous"}</SelectItem>
              {filter.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          </div>
        ))}

        {onExportPDF && null}
      </div>

      {/* Table */}
      {renderMobileCard ? <div className={cn("grid min-w-0 grid-cols-1 gap-3", cardBreakpoint === "xl" ? "xl:hidden" : "md:hidden")}>{paginatedData.length ? paginatedData.map((item, index) => <div className="min-w-0" key={getDataTableRowKey(item, idKey, index)}>{renderMobileCard(item)}</div>) : <p role="status" className="rounded-xl border p-5 text-muted-foreground">{data.length ? "Aucun résultat pour ces critères." : "Aucun élément enregistré."}</p>}</div> : null}
      <div className={cn("overflow-hidden rounded-xl border border-border/80 bg-card/90 shadow-[0_12px_30px_rgba(1,10,20,0.12)]", renderMobileCard && (cardBreakpoint === "xl" ? "hidden xl:block" : "hidden md:block"))}>
        <Table className={tableClassName}>
          <TableHeader>
            <TableRow className="bg-muted/70 hover:bg-muted/70">
              {columns.map((column) => (
                <TableHead
                  key={String(column.key)}
                  className={cn("font-semibold", column.className)}
                >
                  {column.header}
                </TableHead>
              ))}
              {(detailHref || renderActions) && (
                <TableHead className={cn("w-[100px] text-center", actionsClassName)}>Actions</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (detailHref || renderActions ? 1 : 0)}
                  className="h-24 text-center text-muted-foreground"
                >
                  {data.length ? "Aucun résultat pour ces critères." : "Aucun élément enregistré."}
                </TableCell>
              </TableRow>
            ) : (
              paginatedData.map((item, index) => (
                <TableRow key={getDataTableRowKey(item, idKey, index)} className="hover:bg-muted/30">
                  {columns.map((column) => (
                    <TableCell
                      key={String(column.key)}
                      className={column.className}
                    >
                      {column.render
                        ? column.render(item)
                        : formatDateField(getValue(item, column.key), String(column.key), column.header)}
                    </TableCell>
                  ))}
                  {(detailHref || renderActions) && (
                    <TableCell className={cn("text-center", actionsClassName)}>
                      <div className="flex items-center justify-center gap-1">{detailHref ? <Button asChild variant="ghost" size="icon-sm">
                        <Link href={detailHref(item)} aria-label="Voir le détail" title="Voir le détail">
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button> : null}{renderActions?.(item)}</div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>Afficher</span>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => {
              setPageSize(Number(value))
              setCurrentPage(1)
            }}
          >
            <SelectTrigger className="w-[70px]" aria-label="Nombre d’éléments par page">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
            </SelectContent>
          </Select>
          <span>
            sur {filteredData.length} résultat{filteredData.length > 1 ? "s" : ""}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(Math.max(1, page - 1))}
            disabled={page === 1}
            aria-label="Page précédente"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} sur {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            aria-label="Page suivante"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
