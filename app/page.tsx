"use client"

import type React from "react"

import { useState, useEffect, useMemo } from "react" // Added React import for JSX.Element type
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Plus,
  Search,
  Download,
  Pencil,
  Trash2,
  Users,
  Crown,
  UserCheck,
  Building2,
  Clock,
  LogOut,
  FileText,
  User,
} from "lucide-react"
import { RegisterSW } from "@/components/register-sw"
import { Separator } from "@/components/ui/separator" // Added Separator

type Prisoner = {
  id: string // UUID from Supabase
  full_name: string
  section: Section
  article: string
  bedroom_number: string
  prof_uchet: string
  position: Position
  sentence_duration?: string
  additional_punishment?: string
  sentence_start?: string
  sentence_end?: string
  prisoner_number: number
  unit_number: number
}

type Section = "СОБ" | "СОД" | "ФО" | "РК"
type Position = "none" | "leader" | "secretary" | "chairman" // Updated Position type for Supabase

const SECTIONS: Section[] = ["СОБ", "СОД", "ФО", "РК"]
const POSITIONS: { value: Position; label: string; icon?: React.JSX.Element; shortLabel?: string }[] = [
  { value: "none", label: "Нет должности" },
  { value: "leader", label: "Руководитель секции", icon: <Crown className="h-3 w-3" />, shortLabel: "Руководитель" }, // Updated label
  { value: "secretary", label: "Секретарь СО", icon: <FileText className="h-3 w-3" />, shortLabel: "Секретарь" }, // Updated label
  { value: "chairman", label: "Председатель СО", icon: <UserCheck className="h-3 w-3" />, shortLabel: "Председатель" }, // Updated label
]

// Removed INITIAL_DATA_UNIT_1 and INITIAL_DATA_UNIT_2 as data will be fetched from Supabase

const DATA_VERSION = "6.0" // This is no longer relevant for Supabase

export default function PrisonerDatabase() {
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const sessionData = localStorage.getItem("auth_session")

    if (!sessionData) {
      router.push("/login")
      return
    }

    const session = JSON.parse(sessionData)

    // Check if session is expired
    if (Date.now() > session.expiresAt) {
      localStorage.removeItem("auth_session")
      router.push("/login")
      return
    }

    // Set default unit based on user
  }, [router])

  const [currentUnit, setCurrentUnit] = useState<1 | 2>(() => {
    if (typeof window !== "undefined") {
      const sessionData = localStorage.getItem("auth_session")
      if (sessionData) {
        const session = JSON.parse(sessionData)
        return session.defaultUnit || 2
      }
    }
    return 2
  })
  const [prisoners, setPrisoners] = useState<Prisoner[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [filterSection, setFilterSection] = useState<string>("all")
  const [filterPosition, setFilterPosition] = useState<string>("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingPrisoner, setEditingPrisoner] = useState<Prisoner | null>(null)
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false)
  const [detailPrisoner, setDetailPrisoner] = useState<Prisoner | null>(null)
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false)
  const [exportOptions, setExportOptions] = useState({
    basicInfo: true,
    sentenceInfo: true,
    includePosition: true,
    includeSentence: true,
  })

  // State for the add prisoner form, adapted for new fields
  const [formData, setFormData] = useState({
    name: "", // Renamed from fio to name
    section: "СОБ" as Section,
    article: "",
    room: "",
    profUchet: "",
    position: "none" as Position,
    sentenceDuration: "", // Renamed from sentence
    additionalPunishment: "",
    sentenceStart: "",
    sentenceEnd: "",
  })

  // State for the edit prisoner form, adapted for new fields
  const [editData, setEditData] = useState({
    id: "",
    name: "", // Renamed from fio to name
    section: "СОБ" as Section,
    article: "",
    room: "",
    profUchet: "",
    position: "none" as Position,
    sentenceDuration: "", // Renamed from sentence
    additionalPunishment: "",
    sentenceStart: "",
    sentenceEnd: "",
  })

  // State to control dialog visibility
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [prisonerToDeleteId, setPrisonerToDeleteId] = useState<string | null>(null)
  const [detailData, setDetailData] = useState<Prisoner | null>(null) // For detail dialog

  // New state variables for dialogs
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [selectedPrisoner, setSelectedPrisoner] = useState<Prisoner | null>(null)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // State for document generation
  const [showDocumentsDialog, setShowDocumentsDialog] = useState(false)
  const [selectedDocumentType, setSelectedDocumentType] = useState<string | null>(null)
  const [planSODates, setPlanSODates] = useState({
    itogZasedanie: "",
    zasedanieSO: "",
    zasedanieSOD: "",
    sobranieGazety: "",
    sobranieTrudPut: "",
    sport1: "",
    sport2: "",
    sport3: "",
    sport4: "",
    sport5: "",
    zasedanieSOB: "",
    phd1: "",
    phd2: "",
    phd3: "",
    phd4: "",
    phd5: "",
    vypuskGazety: "",
    month: "",
  })

  const DOCUMENT_TYPES = [
    "План СО",
    "Итоговое Заседание",
    "Заседание СО",
    "Заседание СОД",
    "Заседание СОБ",
    "Выписка из протокола",
    "Бирка на кровать",
    "Заявление о принятии в секцию",
  ]

  const handleGeneratePlanSO = async () => {
    try {
      const docxtemplater = (await import("docxtemplater")).default
      const PizZip = (await import("pizzip")).default
      const { saveAs } = await import("file-saver")

      const response = await fetch("/templates/plan-so.docx")
      const arrayBuffer = await response.arrayBuffer()

      const zip = new PizZip(arrayBuffer)
      const doc = new docxtemplater(zip, {
        paragraphLoop: true,
        linebreaks: true,
      })

      doc.render({
        itogZasedanie: planSODates.itogZasedanie,
        zasedanieSO: planSODates.zasedanieSO,
        zasedanieSOD: planSODates.zasedanieSOD,
        sobranieGazety: planSODates.sobranieGazety,
        sobranieTrudPut: planSODates.sobranieTrudPut,
        sport: [planSODates.sport1, planSODates.sport2, planSODates.sport3, planSODates.sport4, planSODates.sport5]
          .filter(Boolean)
          .join(", "),
        zasedanieSOB: planSODates.zasedanieSOB,
        phd: [planSODates.phd1, planSODates.phd2, planSODates.phd3, planSODates.phd4, planSODates.phd5]
          .filter(Boolean)
          .join(", "),
        vypuskGazety: planSODates.vypuskGazety,
        month: planSODates.month,
      })

      const blob = doc.getZip().generate({
        type: "blob",
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      })

      saveAs(blob, `План_СО_${planSODates.month || "документ"}.docx`)

      setSelectedDocumentType(null)
      setPlanSODates({
        itogZasedanie: "",
        zasedanieSO: "",
        zasedanieSOD: "",
        sobranieGazety: "",
        sobranieTrudPut: "",
        sport1: "",
        sport2: "",
        sport3: "",
        sport4: "",
        sport5: "",
        zasedanieSOB: "",
        phd1: "",
        phd2: "",
        phd3: "",
        phd4: "",
        phd5: "",
        vypuskGazety: "",
        month: "",
      })
    } catch (error) {
      console.error("Ошибка генерации документа:", error)
      alert("Ошибка при генерации документа. Проверьте шаблон.")
    }
  }

  useEffect(() => {
    loadPrisoners()
  }, [currentUnit])

  const loadPrisoners = async () => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase
        .from("prisoners")
        .select("*")
        .eq("unit_number", currentUnit)
        .order("full_name", { ascending: true })

      if (error) throw error
      setPrisoners(data || [])
    } catch (error) {
      console.error("Error loading prisoners:", error)
    } finally {
      setIsLoading(false)
    }
  }

  // Function to get display value for section and position badge
  const getSectionDisplay = (section: Section, position: Position) => {
    let display = section
    if (position !== "none") {
      switch (position) {
        case "leader":
          display += " (Рук.)"
          break
        case "secretary":
          display += " (Сек.)"
          break
        case "chairman":
          display += " (Пред.)"
          break
      }
    }
    return display
  }

  // Function to get section badge color
  const getSectionBadge = (section: Section) => {
    let colorClass = ""
    switch (section) {
      case "СОБ":
        colorClass = "bg-blue-500 hover:bg-blue-600"
        break
      case "СОД":
        colorClass = "bg-green-500 hover:bg-green-600"
        break
      case "ФО":
        colorClass = "bg-orange-500 hover:bg-orange-600"
        break
      case "РК":
        colorClass = "bg-purple-500 hover:bg-purple-600"
        break
      default:
        colorClass = "bg-gray-500 hover:bg-gray-600"
    }
    return <Badge className={` ${colorClass}`}>{section}</Badge>
  }

  // Function to get position badge
  const getPositionBadge = (position: Position) => {
    let label = ""
    let icon = null
    let badgeColor = "bg-gray-200 text-gray-800" // Default color

    switch (position) {
      case "leader":
        label = "Рук."
        icon = <Crown className="h-3 w-3 mr-1" />
        badgeColor = "bg-yellow-200 text-yellow-800"
        break
      case "secretary":
        label = "Сек."
        icon = <FileText className="h-3 w-3 mr-1" />
        badgeColor = "bg-blue-200 text-blue-800"
        break
      case "chairman":
        label = "Пред."
        icon = <UserCheck className="h-3 w-3 mr-1" />
        badgeColor = "bg-indigo-200 text-indigo-800"
        break
    }

    return (
      <Badge variant="outline" className={`text-xs ${badgeColor} flex items-center gap-1`}>
        {icon}
        {label}
      </Badge>
    )
  }

  // Function to handle adding a prisoner
  const addPrisoner = async () => {
    if (!formData.name || !formData.section) {
      alert("Заполните обязательные поля (ФИО и Секция)")
      return
    }
    try {
      const { data: existingPrisoners } = await supabase
        .from("prisoners")
        .select("prisoner_number")
        .eq("unit_number", currentUnit)
        .order("prisoner_number", { ascending: false })
        .limit(1)
      const nextNumber =
        existingPrisoners && existingPrisoners.length > 0 ? existingPrisoners[0].prisoner_number + 1 : 1
      const { data, error } = await supabase
        .from("prisoners")
        .insert([
          {
            prisoner_number: nextNumber,
            full_name: formData.name,
            section: formData.section,
            article: formData.article,
            bedroom_number: formData.room,
            prof_uchet: formData.profUchet,
            position: formData.position === "none" ? null : formData.position,
            sentence_duration: formData.sentenceDuration,
            additional_punishment: formData.additionalPunishment,
            sentence_start: formData.sentenceStart || null,
            sentence_end: formData.sentenceEnd || null,
            unit_number: currentUnit,
          },
        ])
        .select()

      if (error) throw error

      if (data) {
        await loadPrisoners()
        setFormData({
          name: "",
          section: "СОБ",
          article: "",
          room: "",
          profUchet: "",
          position: "none",
          sentenceDuration: "",
          additionalPunishment: "",
          sentenceStart: "",
          sentenceEnd: "",
        })
        setShowAddDialog(false)
      }
    } catch (error) {
      console.error("Error adding prisoner:", error)
      alert("Ошибка при добавлении записи")
    }
  }

  // Function to handle updating a prisoner
  const updatePrisoner = async () => {
    if (!editData.id) {
      // Check if editData has an id before attempting update
      console.error("Cannot update prisoner: no ID found.")
      return
    }

    try {
      const { error } = await supabase
        .from("prisoners")
        .update({
          full_name: editData.name,
          section: editData.section,
          article: editData.article,
          bedroom_number: editData.room,
          prof_uchet: editData.profUchet,
          position: editData.position === "none" ? null : editData.position,
          sentence_duration: editData.sentenceDuration,
          additional_punishment: editData.additionalPunishment,
          sentence_start: editData.sentenceStart || null,
          sentence_end: editData.sentenceEnd || null,
        })
        .eq("id", editData.id)

      if (error) throw error

      await loadPrisoners()
      setShowEditDialog(false)
    } catch (error) {
      console.error("Error updating prisoner:", error)
      alert("Ошибка при обновлении записи")
    }
  }

  // Function to handle deleting a prisoner
  const deletePrisoner = async (id: string) => {
    try {
      const { error } = await supabase.from("prisoners").delete().eq("id", id)
      if (error) throw error
      await loadPrisoners()
      setShowDeleteDialog(false)
      setPrisonerToDeleteId(null)
    } catch (error) {
      console.error("Error deleting prisoner:", error)
      alert("Ошибка при удалении записи")
    }
  }

  // Function to open the edit dialog
  const openEditDialog = (prisoner: Prisoner) => {
    setEditData({
      id: prisoner.id,
      name: prisoner.full_name,
      section: prisoner.section,
      article: prisoner.article,
      room: prisoner.bedroom_number,
      profUchet: prisoner.prof_uchet || "",
      position: prisoner.position || "none",
      sentenceDuration: prisoner.sentence_duration || "",
      additionalPunishment: prisoner.additional_punishment || "",
      sentenceStart: prisoner.sentence_start || "",
      sentenceEnd: prisoner.sentence_end || "",
    })
    setShowEditDialog(true)
  }

  // Function to open the detail dialog
  const openDetailDialog = (prisoner: Prisoner) => {
    setDetailData(prisoner)
    setIsDetailDialogOpen(true)
  }

  // Function to open the delete confirmation dialog
  const openDeleteDialog = (id: string) => {
    setPrisonerToDeleteId(id)
    setShowDeleteDialog(true)
  }

  const handleLogout = () => {
    localStorage.removeItem("auth_session")
    router.push("/login")
  }

  // Updated filteredPrisoners to use new field names and simplified position filtering
  const filteredPrisoners = useMemo(() => {
    return prisoners
      .filter((prisoner) => {
        const matchesSearch =
          prisoner.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (prisoner.article || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
          (prisoner.bedroom_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
          (prisoner.prof_uchet || "").toLowerCase().includes(searchQuery.toLowerCase())
        const matchesSection = filterSection === "all" || prisoner.section === filterSection
        const matchesPosition = filterPosition === "all" || prisoner.position === filterPosition
        return matchesSearch && matchesSection && matchesPosition
      })
      .sort((a, b) => {
        // Sort by last name (first word in FIO)
        const lastNameA = a.full_name.split(" ")[0] || "" // Added fallback for empty strings
        const lastNameB = b.full_name.split(" ")[0] || "" // Added fallback for empty strings
        return lastNameA.localeCompare(lastNameB, "ru")
      })
  }, [prisoners, searchQuery, filterSection, filterPosition])

  const stats = useMemo(() => {
    return {
      total: prisoners.length,
      СОБ: prisoners.filter((p) => p.section === "СОБ").length,
      СОД: prisoners.filter((p) => p.section === "СОД").length,
      ФО: prisoners.filter((p) => p.section === "ФО").length,
      РК: prisoners.filter((p) => p.section === "РК").length,
    }
  }, [prisoners])

  const exportToExcel = () => {
    setIsExportDialogOpen(true)
  }

  const performExport = async () => {
    const XLSX = await import("xlsx")

    const dataToExport = filteredPrisoners.map((p, index) => {
      const baseData: any = {
        "№": index + 1,
        ФИО: p.full_name,
        Секция: getSectionDisplay(p.section, p.position),
        Статья: p.article || "-",
        Спальня: p.bedroom_number || "-",
        "Проф. учет": p.prof_uchet || "-",
      }

      if (exportOptions.includePosition && p.position) {
        baseData["Должность"] = POSITIONS.find((pos) => pos.value === p.position)?.label || "-"
      }

      if (exportOptions.includeSentence) {
        baseData["Срок наказания"] = p.sentence_duration || "-"
        baseData["Доп. наказание"] = p.additional_punishment || "-"
        baseData["Начало срока"] = p.sentence_start || "-"
        baseData["Конец срока"] = p.sentence_end || "-"
      }

      return baseData
    })

    const ws = XLSX.utils.json_to_sheet(dataToExport)

    const colCount = Object.keys(dataToExport[0] || {}).length
    const colWidths = [{ wch: 5 }, { wch: 30 }, { wch: 15 }]

    if (exportOptions.includePosition) {
      colWidths.push({ wch: 15 }, { wch: 10 })
    }
    colWidths.push({ wch: 20 })

    if (exportOptions.includeSentence) {
      colWidths.push({ wch: 15 }, { wch: 20 }, { wch: 15 }, { wch: 15 })
    }

    ws["!cols"] = colWidths

    const headerCells = Array.from({ length: colCount }, (_, i) => XLSX.utils.encode_cell({ r: 0, c: i }))

    headerCells.forEach((cell) => {
      if (ws[cell]) {
        ws[cell].s = {
          fill: { fgColor: { rgb: "4472C4" } },
          font: { bold: true, color: { rgb: "FFFFFF" } },
          alignment: { horizontal: "center", vertical: "center" },
          border: {
            top: { style: "thin", color: { rgb: "000000" } },
            bottom: { style: "thin", color: { rgb: "000000" } },
            left: { style: "thin", color: { rgb: "000000" } },
            right: { style: "thin", color: { rgb: "000000" } },
          },
        }
      }
    })

    const range = XLSX.utils.decode_range(ws["!ref"] || "A1")
    for (let R = range.s.r + 1; R <= range.e.r; ++R) {
      const prisoner = filteredPrisoners[R - 1]
      const isEven = R % 2 === 0
      const bgColor = isEven ? "F2F2F2" : "FFFFFF"

      for (let C = range.s.c; C <= range.e.c; ++C) {
        const cellAddress = XLSX.utils.encode_cell({ r: R, c: C })
        if (!ws[cellAddress]) continue

        ws[cellAddress].s = {
          fill: { fgColor: { rgb: bgColor } },
          border: {
            top: { style: "thin", color: { rgb: "D0D0D0" } },
            bottom: { style: "thin", color: { rgb: "D0D0D0" } },
            left: { style: "thin", color: { rgb: "D0D0D0" } },
            right: { style: "thin", color: { rgb: "D0D0D0" } },
          },
          alignment: { vertical: "center" },
        }

        if (C === 2 && prisoner) {
          const sectionColors: Record<Section, string> = {
            СОБ: "3B82F6",
            СОД: "10B981",
            ФО: "F59E0B",
            РК: "8B5CF6",
          }
          ws[cellAddress].s.fill = { fgColor: { rgb: sectionColors[prisoner.section] } }
          ws[cellAddress].s.font = { bold: true, color: { rgb: "FFFFFF" } }
          ws[cellAddress].s.alignment = { horizontal: "center", vertical: "center" }
        }

        if (exportOptions.includePosition && C === 5 && prisoner && prisoner.position !== "none") {
          const positionColors: Record<string, string> = {
            leader: "FCD34D",
            secretary: "93C5FD",
            chairman: "C4B5FD",
          }
          if (positionColors[prisoner.position]) {
            ws[cellAddress].s.fill = { fgColor: { rgb: positionColors[prisoner.position] } }
            ws[cellAddress].s.font = { bold: true }
            ws[cellAddress].s.alignment = { horizontal: "center", vertical: "center" }
          }
        }
      }
    }

    ws["!freeze"] = { xSplit: 0, ySplit: 1 }

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, `Отряд №${currentUnit}`)

    const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" })
    const blob = new Blob([wbout], { type: "application/octet-stream" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `Отряд_${currentUnit}_${new Date().toLocaleDateString("ru-RU")}.xlsx`
    link.click()
    URL.revokeObjectURL(url)

    setIsExportDialogOpen(false)
  }

  const getSectionColor = (section: Section) => {
    const colors = {
      СОБ: "bg-blue-500",
      СОД: "bg-green-500",
      ФО: "bg-amber-500",
      РК: "bg-purple-500",
    }
    return colors[section]
  }

  const getPositionIcon = (position: Position) => {
    switch (position) {
      case "leader":
        return <Crown className="h-3 w-3" />
      case "secretary":
        return <FileText className="h-3 w-3" /> // Changed icon to FileText
      case "chairman":
        return <UserCheck className="h-3 w-3" />
      default:
        return null
    }
  }

  const getShortPosition = (position: Position) => {
    switch (position) {
      case "leader":
        return "Руководитель"
      case "secretary":
        return "Секретарь"
      case "chairman":
        return "Председатель"
      default:
        return ""
    }
  }

  const handleRowClick = (prisoner: Prisoner) => {
    openDetailDialog(prisoner)
  }

  const handleEdit = (prisoner: Prisoner) => {
    openEditDialog(prisoner)
  }

  const handleDelete = (id: string) => {
    openDeleteDialog(id)
  }

  return (
    // Apply new background and padding
    <div className="min-h-screen bg-slate-50">
      {" "}
      {/* Changed background color */}
      <RegisterSW />
      <div className="container mx-auto p-4 sm:p-6 lg:p-8 max-w-7xl pl-4 sm:pl-6 lg:pl-8">
        {" "}
        {/* Adjusted padding and max-width */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          {" "}
          {/* Adjusted flex properties */}
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 mb-2">
              {" "}
              {/* Adjusted text color and size */}
              База данных отряда №{currentUnit}
            </h1>
            <p className="text-sm sm:text-base text-slate-600">
              {" "}
              {/* Adjusted text color */}
              Система учета осужденных и управления данными
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {" "}
            {/* Added flex-wrap for responsiveness */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDocumentsDialog(true)}
              className="flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              Работа с документами
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentUnit(currentUnit === 1 ? 2 : 1)}
              className="flex items-center gap-2"
            >
              <Building2 className="h-4 w-4" /> {/* Adjusted icon size */}
              Отряд №{currentUnit === 1 ? 2 : 1}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="flex items-center gap-2 bg-transparent"
            >
              {" "}
              {/* Added Logout button */}
              <LogOut className="h-4 w-4" /> {/* Added LogOut icon */}
              Выход
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4 mb-4 sm:mb-6">
          <Card>
            <CardHeader className="pb-1 sm:pb-2 pt-3 sm:pt-4 px-3 sm:px-4">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground flex items-center gap-1 sm:gap-2">
                <Users className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Всего</span>
                <span className="sm:hidden">Все</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3 sm:pb-4 pt-0 px-3 sm:px-4">
              <div className="text-2xl sm:text-3xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>
          {SECTIONS.map((section) => (
            <Card key={section}>
              <CardHeader className="pb-1 sm:pb-2 pt-3 sm:pt-4 px-3 sm:px-4">
                <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">{section}</CardTitle>
              </CardHeader>
              <CardContent className="pb-3 sm:pb-4 pt-0 px-3 sm:px-4">
                <div className="text-2xl sm:text-3xl font-bold">{stats[section]}</div>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          {" "}
          {/* Adjusted gap and removed mb-6 */}
          <div className="relative flex-1">
            {" "}
            {/* Adjusted flex properties */}
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Поиск по ФИО, статье, спальне или проф. учету..." // Updated placeholder
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-10" // Adjusted input height
            />
          </div>
          <Select value={filterSection} onValueChange={setFilterSection}>
            <SelectTrigger className="w-full sm:w-48 h-10">
              {" "}
              {/* Adjusted trigger height */}
              <SelectValue placeholder="Все секции" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все секции</SelectItem>
              <SelectItem value="СОБ">СОБ</SelectItem>
              <SelectItem value="СОД">СОД</SelectItem>
              <SelectItem value="ФО">ФО</SelectItem>
              <SelectItem value="РК">РК</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterPosition} onValueChange={setFilterPosition}>
            <SelectTrigger className="w-full sm:w-48 h-10">
              {" "}
              {/* Adjusted trigger height */}
              <SelectValue placeholder="Все должности" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все должности</SelectItem>
              <SelectItem value="leader">Руководители</SelectItem> {/* Updated select item values */}
              <SelectItem value="secretary">Секретари</SelectItem> {/* Updated select item values */}
              <SelectItem value="chairman">Председатели</SelectItem> {/* Updated select item values */}
              <SelectItem value="none">Без должности</SelectItem>
            </SelectContent>
          </Select>
          <Button
            onClick={exportToExcel} // Changed to call the new exportToExcel function
            variant="outline"
            className="gap-2 bg-transparent w-full sm:w-auto h-10 sm:h-auto"
          >
            <Download className="h-4 w-4" />
            Excel
          </Button>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button className="gap-2 w-full sm:w-auto h-10 sm:h-auto">
                <Plus className="h-4 w-4" />
                Добавить
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto max-w-[95vw] sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle className="text-xl sm:text-2xl">Добавить осужденного</DialogTitle>
                <DialogDescription className="text-sm sm:text-base">
                  Заполните все необходимые поля для добавления нового осужденного в базу данных
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 sm:space-y-6 pt-4">
                {/* Basic Information Section */}
                <div className="space-y-3 sm:space-y-4">
                  <h3 className="text-base sm:text-lg font-semibold flex items-center gap-2">
                    <Users className="h-4 w-4 sm:h-5 sm:w-5" />
                    Основная информация
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div className="sm:col-span-2">
                      <Label htmlFor="name" className="text-sm sm:text-base">
                        ФИО *
                      </Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Иванов Иван Иванович"
                        className="mt-1.5 h-10 sm:h-auto"
                      />
                    </div>
                    <div>
                      <Label htmlFor="section" className="text-sm sm:text-base">
                        Секция *
                      </Label>
                      <Select
                        value={formData.section}
                        onValueChange={(value) => setFormData({ ...formData, section: value as Section })}
                      >
                        <SelectTrigger id="section" className="mt-1.5 h-10 sm:h-auto">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {SECTIONS.map((section) => (
                            <SelectItem key={section} value={section}>
                              {section}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="room" className="text-sm sm:text-base">
                        Номер спальни
                      </Label>
                      <Input
                        id="room"
                        value={formData.room}
                        onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                        placeholder="12"
                        className="mt-1.5 h-10 sm:h-auto"
                      />
                    </div>
                    <div>
                      <Label htmlFor="profUchet" className="text-sm sm:text-base">
                        Проф. учет
                      </Label>
                      <Input
                        id="profUchet"
                        value={formData.profUchet}
                        onChange={(e) => setFormData({ ...formData, profUchet: e.target.value })}
                        placeholder="Экстремизм"
                        className="mt-1.5 h-10 sm:h-auto"
                      />
                    </div>
                    <div>
                      <Label htmlFor="article" className="text-sm sm:text-base">
                        Статья
                      </Label>
                      <Input
                        id="article"
                        value={formData.article}
                        onChange={(e) => setFormData({ ...formData, article: e.target.value })}
                        placeholder="228 ч.2"
                        className="mt-1.5 h-10 sm:h-auto"
                      />
                    </div>
                    <div>
                      <Label htmlFor="position" className="text-sm sm:text-base">
                        Должность
                      </Label>
                      <Select
                        value={formData.position}
                        onValueChange={(value) => setFormData({ ...formData, position: value as Position })}
                      >
                        <SelectTrigger id="position" className="mt-1.5 h-10 sm:h-auto">
                          <SelectValue placeholder="Выберите должность" />
                        </SelectTrigger>
                        <SelectContent>
                          {POSITIONS.map((pos) => (
                            <SelectItem key={pos.value} value={pos.value}>
                              {pos.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Sentence Information Section */}
                <div className="space-y-3 sm:space-y-4 pt-3 sm:pt-4 border-t">
                  <h3 className="text-base sm:text-lg font-semibold flex items-center gap-2">
                    <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
                    Информация о сроке
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <Label htmlFor="sentenceDuration" className="text-sm sm:text-base">
                        Срок наказания
                      </Label>
                      <Input
                        id="sentenceDuration"
                        value={formData.sentenceDuration}
                        onChange={(e) => setFormData({ ...formData, sentenceDuration: e.target.value })}
                        placeholder="5 лет"
                        className="mt-1.5 h-10 sm:h-auto"
                      />
                    </div>
                    <div>
                      <Label htmlFor="additionalPunishment" className="text-sm sm:text-base">
                        Дополнительное наказание
                      </Label>
                      <Input
                        id="additionalPunishment"
                        value={formData.additionalPunishment}
                        onChange={(e) => setFormData({ ...formData, additionalPunishment: e.target.value })}
                        placeholder="Штраф 10000"
                        className="mt-1.5 h-10 sm:h-auto"
                      />
                    </div>
                    <div>
                      <Label htmlFor="sentenceStart" className="text-sm sm:text-base">
                        Начало срока
                      </Label>
                      <Input
                        id="sentenceStart"
                        type="date"
                        value={formData.sentenceStart}
                        onChange={(e) => setFormData({ ...formData, sentenceStart: e.target.value })}
                        className="mt-1.5 h-10 sm:h-auto"
                      />
                    </div>
                    <div>
                      <Label htmlFor="sentenceEnd" className="text-sm sm:text-base">
                        Конец срока
                      </Label>
                      <Input
                        id="sentenceEnd"
                        type="date"
                        value={formData.sentenceEnd}
                        onChange={(e) => setFormData({ ...formData, sentenceEnd: e.target.value })}
                        className="mt-1.5 h-10 sm:h-auto"
                      />
                    </div>
                  </div>
                </div>

                <Button
                  onClick={addPrisoner} // Changed to call the new addPrisoner function
                  className="w-full h-10 sm:h-11 text-sm sm:text-base"
                  disabled={!formData.name} // Disabled if name is empty
                >
                  Добавить осужденного
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              {isLoading ? (
                <div className="flex items-center justify-center p-12">
                  <p className="text-slate-600">Загрузка данных...</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-100">
                      <TableHead className="w-12 sm:w-16 font-semibold text-slate-900 text-center">№</TableHead>
                      <TableHead className="font-semibold text-slate-700 text-center">ФИО</TableHead>
                      <TableHead className="font-semibold text-slate-700 text-center">Секция</TableHead>
                      <TableHead className="font-semibold text-slate-700 text-center">Статья</TableHead>
                      <TableHead className="font-semibold text-slate-700 text-center">Спальня</TableHead>
                      <TableHead className="font-semibold text-slate-700 text-center">Проф. учет</TableHead>
                      <TableHead className="font-semibold text-slate-700 min-w-[100px] md:min-w-[120px] sticky right-0 bg-slate-100 text-center">
                        Действия
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                          Загрузка данных...
                        </TableCell>
                      </TableRow>
                    ) : filteredPrisoners.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                          Нет данных для отображения
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredPrisoners.map((prisoner, index) => (
                        <TableRow
                          key={prisoner.id}
                          onClick={() => handleRowClick(prisoner)}
                          className="cursor-pointer hover:bg-slate-50/80"
                        >
                          <TableCell className="font-mono text-center w-12 sm:w-16">{index + 1}</TableCell>
                          <TableCell className="font-medium">{prisoner.full_name}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {getSectionBadge(prisoner.section)}
                              {prisoner.position && prisoner.position !== "none" && getPositionBadge(prisoner.position)}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-sm">{prisoner.article || "-"}</TableCell>
                          <TableCell className="text-center">{prisoner.bedroom_number || "-"}</TableCell>
                          <TableCell className="text-center">{prisoner.prof_uchet || "-"}</TableCell>
                          <TableCell
                            className="px-2 sm:px-4 min-w-[100px] md:min-w-[120px] sticky right-0 bg-white dark:bg-background"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center gap-1 sm:gap-2 justify-end">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditDialog(prisoner)}
                                className="h-8 w-8 p-0"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openDeleteDialog(prisoner.id)}
                                className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}
            </div>
          </CardContent>
        </Card>
        {/* Detail Dialog */}
        <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <User className="h-5 w-5" /> {/* Used User icon */}
                Основная информация
              </DialogTitle>
            </DialogHeader>
            {detailData && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <div>
                    <Label className="text-slate-600 text-sm">ФИО</Label>
                    <p className="text-lg font-semibold mt-1">{detailData.full_name}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-slate-600 text-sm">Секция</Label>
                      <div className="mt-1">{getSectionBadge(detailData.section)}</div>
                    </div>
                    <div>
                      <Label className="text-slate-600 text-sm">Номер спальни</Label>
                      <p className="text-base font-medium mt-1">{detailData.bedroom_number || "—"}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-slate-600 text-sm">Статья</Label>
                      <p className="text-base font-medium font-mono mt-1">{detailData.article || "—"}</p>
                    </div>
                    <div>
                      <Label className="text-slate-600 text-sm">Проф. учет</Label>
                      <p className="text-base font-medium mt-1">{detailData.prof_uchet || "—"}</p>
                    </div>
                    <div className="col-span-2">
                      <Label className="text-slate-600 text-sm">Должность</Label>
                      {detailData.position && detailData.position !== "none" ? (
                        <div className="mt-1">{getPositionBadge(detailData.position)}</div>
                      ) : (
                        <p className="text-slate-500">Нет должности</p>
                      )}
                    </div>
                  </div>
                </div>
                <Separator /> {/* Added Separator */}
                <div className="space-y-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Информация о сроке
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-slate-600 text-sm">Срок наказания</Label>
                      <p className="text-base mt-1">{detailData.sentence_duration || "—"}</p>
                    </div>
                    <div>
                      <Label className="text-slate-600 text-sm">Дополнительное наказание</Label>
                      <p className="text-base mt-1">{detailData.additional_punishment || "—"}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-slate-600 text-sm">Начало срока</Label>
                      <p className="text-base font-mono mt-1">{detailData.sentence_start || "—"}</p>
                    </div>
                    <div>
                      <Label className="text-slate-600 text-sm">Конец срока</Label>
                      <p className="text-base font-mono mt-1">{detailData.sentence_end || "—"}</p>
                    </div>
                  </div>
                </div>
                <Button
                  onClick={() => {
                    setIsDetailDialogOpen(false)
                    openEditDialog(detailData) // Use detailData here
                  }}
                  className="w-full"
                >
                  Редактировать
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
        {/* Edit Dialog */}
        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent className="max-h-[90vh] overflow-y-auto max-w-[95vw] sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl sm:text-2xl">Редактировать данные</DialogTitle>
              <DialogDescription className="text-sm sm:text-base">
                Внесите изменения в данные осужденного
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 sm:space-y-6 pt-4">
              {/* Basic Information Section */}
              <div className="space-y-3 sm:space-y-4">
                <h3 className="text-base sm:text-lg font-semibold flex items-center gap-2">
                  <Users className="h-4 w-4 sm:h-5 sm:w-5" />
                  Основная информация
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="sm:col-span-2">
                    <Label htmlFor="edit-name" className="text-sm sm:text-base">
                      ФИО *
                    </Label>
                    <Input
                      id="edit-name"
                      value={editData.name}
                      onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                      placeholder="Иванов Иван Иванович"
                      className="mt-1.5 h-10 sm:h-auto"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-section" className="text-sm sm:text-base">
                      Секция *
                    </Label>
                    <Select
                      value={editData.section}
                      onValueChange={(value) => setEditData({ ...editData, section: value as Section })}
                    >
                      <SelectTrigger id="edit-section" className="mt-1.5 h-10 sm:h-auto">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SECTIONS.map((section) => (
                          <SelectItem key={section} value={section}>
                            {section}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="edit-room" className="text-sm sm:text-base">
                      Номер спальни
                    </Label>
                    <Input
                      id="edit-room"
                      value={editData.room}
                      onChange={(e) => setEditData({ ...editData, room: e.target.value })}
                      placeholder="12"
                      className="mt-1.5 h-10 sm:h-auto"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-profUchet" className="text-sm sm:text-base">
                      Проф. учет
                    </Label>
                    <Input
                      id="edit-profUchet"
                      value={editData.profUchet}
                      onChange={(e) => setEditData({ ...editData, profUchet: e.target.value })}
                      placeholder="Экстремизм"
                      className="mt-1.5 h-10 sm:h-auto"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-article" className="text-sm sm:text-base">
                      Статья
                    </Label>
                    <Input
                      id="edit-article"
                      value={editData.article}
                      onChange={(e) => setEditData({ ...editData, article: e.target.value })}
                      placeholder="228 ч.2"
                      className="mt-1.5 h-10 sm:h-auto"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-position" className="text-sm sm:text-base">
                      Должность
                    </Label>
                    <Select
                      value={editData.position}
                      onValueChange={(value) => setEditData({ ...editData, position: value as Position })}
                    >
                      <SelectTrigger id="edit-position" className="mt-1.5 h-10 sm:h-auto">
                        <SelectValue placeholder="Выберите должность" />
                      </SelectTrigger>
                      <SelectContent>
                        {POSITIONS.map((pos) => (
                          <SelectItem key={pos.value} value={pos.value}>
                            {pos.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Sentence Information Section */}
              <div className="space-y-3 sm:space-y-4 pt-3 sm:pt-4 border-t">
                <h3 className="text-base sm:text-lg font-semibold flex items-center gap-2">
                  <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
                  Информация о сроке
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <Label htmlFor="edit-sentenceDuration" className="text-sm sm:text-base">
                      Срок наказания
                    </Label>
                    <Input
                      id="edit-sentenceDuration"
                      value={editData.sentenceDuration}
                      onChange={(e) => setEditData({ ...editData, sentenceDuration: e.target.value })}
                      placeholder="5 лет"
                      className="mt-1.5 h-10 sm:h-auto"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-additionalPunishment" className="text-sm sm:text-base">
                      Дополнительное наказание
                    </Label>
                    <Input
                      id="edit-additionalPunishment"
                      value={editData.additionalPunishment}
                      onChange={(e) => setEditData({ ...editData, additionalPunishment: e.target.value })}
                      placeholder="Штраф 10000"
                      className="mt-1.5 h-10 sm:h-auto"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-sentenceStart" className="text-sm sm:text-base">
                      Начало срока
                    </Label>
                    <Input
                      id="edit-sentenceStart"
                      type="date"
                      value={editData.sentenceStart}
                      onChange={(e) => setEditData({ ...editData, sentenceStart: e.target.value })}
                      className="mt-1.5 h-10 sm:h-auto"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-sentenceEnd" className="text-sm sm:text-base">
                      Конец срока
                    </Label>
                    <Input
                      id="edit-sentenceEnd"
                      type="date"
                      value={editData.sentenceEnd}
                      onChange={(e) => setEditData({ ...editData, sentenceEnd: e.target.value })}
                      className="mt-1.5 h-10 sm:h-auto"
                    />
                  </div>
                </div>
              </div>

              <Button
                onClick={updatePrisoner} // Changed to call the new updatePrisoner function
                className="w-full h-10 sm:h-11 text-sm sm:text-base"
                disabled={!editData.name} // Disabled if name is empty
              >
                Сохранить изменения
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        {/* Delete Confirmation Dialog */}
        <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Удалить осужденного?</DialogTitle>
              <DialogDescription>Вы уверены, что хотите удалить эту запись? Это действие необратимо.</DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-4 mt-4">
              <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
                Отмена
              </Button>
              <Button variant="destructive" onClick={() => prisonerToDeleteId && deletePrisoner(prisonerToDeleteId)}>
                Удалить
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        {/* Export Dialog */}
        <Dialog open={isExportDialogOpen} onOpenChange={setIsExportDialogOpen}>
          <DialogContent className="max-w-[95vw] sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl sm:text-2xl flex items-center gap-2">
                <Download className="h-5 w-5 sm:h-6 sm:w-6" />
                Экспорт в Excel
              </DialogTitle>
              <DialogDescription className="text-sm sm:text-base">
                Выберите, какие данные вы хотите включить в экспорт
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 sm:space-y-6 pt-4">
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-start gap-2 sm:gap-3 p-3 sm:p-4 border rounded-lg">
                  <Checkbox
                    id="basicInfo"
                    checked={exportOptions.basicInfo}
                    onCheckedChange={(checked) => setExportOptions({ ...exportOptions, basicInfo: checked as boolean })}
                    className="mt-0.5 sm:mt-1"
                  />
                  <div className="space-y-1">
                    <Label htmlFor="basicInfo" className="text-sm sm:text-base font-semibold cursor-pointer">
                      Основная информация
                    </Label>
                    <p className="text-xs sm:text-sm text-muted-foreground">Статья, спальня</p>
                  </div>
                </div>

                <div className="flex items-start gap-2 sm:gap-3 p-3 sm:p-4 border rounded-lg">
                  <Checkbox
                    id="includePosition"
                    checked={exportOptions.includePosition}
                    onCheckedChange={(checked) =>
                      setExportOptions({ ...exportOptions, includePosition: checked as boolean })
                    }
                    className="mt-0.5 sm:mt-1"
                  />
                  <div className="space-y-1">
                    <Label htmlFor="includePosition" className="text-sm sm:text-base font-semibold cursor-pointer">
                      Должность
                    </Label>
                    <p className="text-xs sm:text-sm text-muted-foreground">Включить должность осужденного</p>
                  </div>
                </div>

                <div className="flex items-start gap-2 sm:gap-3 p-3 sm:p-4 border rounded-lg">
                  <Checkbox
                    id="includeSentence"
                    checked={exportOptions.includeSentence}
                    onCheckedChange={(checked) =>
                      setExportOptions({ ...exportOptions, includeSentence: checked as boolean })
                    }
                    className="mt-0.5 sm:mt-1"
                  />
                  <div className="space-y-1">
                    <Label htmlFor="includeSentence" className="text-sm sm:text-base font-semibold cursor-pointer">
                      Информация о сроке
                    </Label>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      Срок, дополнительное наказание, даты начала и конца срока
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-2">
                <Button
                  onClick={performExport} // Changed to call performExport
                  className="flex-1 h-10 sm:h-auto"
                  disabled={
                    !exportOptions.basicInfo && !exportOptions.includePosition && !exportOptions.includeSentence
                  }
                >
                  <Download className="h-4 w-4 mr-2" />
                  Экспортировать
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setIsExportDialogOpen(false)}
                  className="flex-1 h-10 sm:h-auto"
                >
                  Отмена
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        {/* Document Generation Dialogs */}
        <Dialog open={showDocumentsDialog} onOpenChange={setShowDocumentsDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Работа с документами
              </DialogTitle>
              <DialogDescription>Выберите тип документа для работы</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DOCUMENT_TYPES.map((docType) => (
                <Button
                  key={docType}
                  variant="outline"
                  className="h-auto py-4 text-left justify-start hover:bg-slate-50 bg-transparent"
                  onClick={() => {
                    setSelectedDocumentType(docType)
                    setShowDocumentsDialog(false)
                  }}
                >
                  <FileText className="h-4 w-4 mr-2 flex-shrink-0" />
                  <span>{docType}</span>
                </Button>
              ))}
            </div>
          </DialogContent>
        </Dialog>
        <Dialog
          open={selectedDocumentType === "План СО"}
          onOpenChange={(open) => !open && setSelectedDocumentType(null)}
        >
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">План СО - Ввод дат</DialogTitle>
              <DialogDescription>Заполните даты для генерации документа План СО</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="month">Месяц *</Label>
                  <Input
                    id="month"
                    placeholder="Январь"
                    value={planSODates.month}
                    onChange={(e) => setPlanSODates({ ...planSODates, month: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="itogZasedanie">Итоговое заседание *</Label>
                  <Input
                    id="itogZasedanie"
                    type="date"
                    value={planSODates.itogZasedanie}
                    onChange={(e) => setPlanSODates({ ...planSODates, itogZasedanie: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="zasedanieSO">Заседание СО *</Label>
                  <Input
                    id="zasedanieSO"
                    type="date"
                    value={planSODates.zasedanieSO}
                    onChange={(e) => setPlanSODates({ ...planSODates, zasedanieSO: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="zasedanieSOD">Заседание СОД *</Label>
                  <Input
                    id="zasedanieSOD"
                    type="date"
                    value={planSODates.zasedanieSOD}
                    onChange={(e) => setPlanSODates({ ...planSODates, zasedanieSOD: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="sobranieGazety">Собрание информирование Газеты *</Label>
                  <Input
                    id="sobranieGazety"
                    type="date"
                    value={planSODates.sobranieGazety}
                    onChange={(e) => setPlanSODates({ ...planSODates, sobranieGazety: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="sobranieTrudPut">Собрание информирование Трудовой путь *</Label>
                  <Input
                    id="sobranieTrudPut"
                    type="date"
                    value={planSODates.sobranieTrudPut}
                    onChange={(e) => setPlanSODates({ ...planSODates, sobranieTrudPut: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Спортивное мероприятие (4-5 дат)</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                  <Input
                    type="date"
                    placeholder="Дата 1"
                    value={planSODates.sport1}
                    onChange={(e) => setPlanSODates({ ...planSODates, sport1: e.target.value })}
                  />
                  <Input
                    type="date"
                    placeholder="Дата 2"
                    value={planSODates.sport2}
                    onChange={(e) => setPlanSODates({ ...planSODates, sport2: e.target.value })}
                  />
                  <Input
                    type="date"
                    placeholder="Дата 3"
                    value={planSODates.sport3}
                    onChange={(e) => setPlanSODates({ ...planSODates, sport3: e.target.value })}
                  />
                  <Input
                    type="date"
                    placeholder="Дата 4"
                    value={planSODates.sport4}
                    onChange={(e) => setPlanSODates({ ...planSODates, sport4: e.target.value })}
                  />
                  <Input
                    type="date"
                    placeholder="Дата 5 (опционально)"
                    value={planSODates.sport5}
                    onChange={(e) => setPlanSODates({ ...planSODates, sport5: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="zasedanieSOB">Заседание СОБ *</Label>
                <Input
                  id="zasedanieSOB"
                  type="date"
                  value={planSODates.zasedanieSOB}
                  onChange={(e) => setPlanSODates({ ...planSODates, zasedanieSOB: e.target.value })}
                />
              </div>
              <div>
                <Label>ПХД (4-5 дат)</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                  <Input
                    type="date"
                    placeholder="Дата 1"
                    value={planSODates.phd1}
                    onChange={(e) => setPlanSODates({ ...planSODates, phd1: e.target.value })}
                  />
                  <Input
                    type="date"
                    placeholder="Дата 2"
                    value={planSODates.phd2}
                    onChange={(e) => setPlanSODates({ ...planSODates, phd2: e.target.value })}
                  />
                  <Input
                    type="date"
                    placeholder="Дата 3"
                    value={planSODates.phd3}
                    onChange={(e) => setPlanSODates({ ...planSODates, phd3: e.target.value })}
                  />
                  <Input
                    type="date"
                    placeholder="Дата 4"
                    value={planSODates.phd4}
                    onChange={(e) => setPlanSODates({ ...planSODates, phd4: e.target.value })}
                  />
                  <Input
                    type="date"
                    placeholder="Дата 5 (опционально)"
                    value={planSODates.phd5}
                    onChange={(e) => setPlanSODates({ ...planSODates, phd5: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="vypuskGazety">Выпуск Газеты *</Label>
                <Input
                  id="vypuskGazety"
                  type="date"
                  value={planSODates.vypuskGazety}
                  onChange={(e) => setPlanSODates({ ...planSODates, vypuskGazety: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => setSelectedDocumentType(null)}>
                Отмена
              </Button>
              <Button onClick={handleGeneratePlanSO}>Сгенерировать документ</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
