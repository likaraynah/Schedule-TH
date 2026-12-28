import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { detectCsvKind, parseCsv, previewImport, toCsv, withBom } from './csv.ts'

describe('csv helpers', () => {
  it('parses quoted RFC-4180 fields and strips BOM', () => {
    const parsed = parseCsv('\uFEFFemployeeId,fullName,position,phone\r\nEMP-001,"สมชาย, ใจดี",ขาย,"081-111-1111"\r\n')
    assert.deepEqual(parsed.headers, ['employeeId', 'fullName', 'position', 'phone'])
    assert.equal(parsed.rows[0][1], 'สมชาย, ใจดี')
  })

  it('detects employee and schedule files', () => {
    assert.equal(detectCsvKind(['employeeId', 'fullName', 'position', 'phone']), 'employees')
    assert.equal(detectCsvKind(['date', 'employeeId', 'checkIn']), 'schedule')
  })

  it('exports UTF-8 BOM content', () => {
    const csv = withBom(toCsv(['ชื่อ'], [['สมชาย']]))
    assert.equal(csv.charCodeAt(0), 0xfeff)
    assert.match(csv, /สมชาย/)
  })

  it('previews invalid schedule rows in Thai', () => {
    const preview = previewImport('date,employeeId,checkIn\n31/02/2026,EMP-001,25:00\n')
    assert.equal(preview.kind, 'schedule')
    assert.ok(preview.issues.length >= 1)
    assert.match(preview.issues[0].message, /วันที่|เวลา/)
  })
})
