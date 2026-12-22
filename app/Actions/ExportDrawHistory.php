<?php

namespace App\Actions;

use App\Models\Activity;
use Illuminate\Support\Carbon;
use RuntimeException;
use Throwable;
use ZipArchive;

class ExportDrawHistory
{
    public function handle(Activity $activity): string
    {
        $sheet = $this->worksheet($activity);
        $path = tempnam(sys_get_temp_dir(), 'draw-');
        if ($path === false) {
            throw new RuntimeException('Cannot create temporary workbook.');
        }

        try {
            $zip = new ZipArchive;
            if ($zip->open($path, ZipArchive::OVERWRITE) !== true) {
                throw new RuntimeException('Cannot open workbook.');
            }

            $zip->addFromString('[Content_Types].xml', <<<'XML'
                <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
                    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
                    <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
                    <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
                </Types>
                XML);
            $zip->addFromString('_rels/.rels', <<<'XML'
                <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
                    <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
                </Relationships>
                XML);
            $zip->addFromString('xl/workbook.xml', <<<'XML'
                <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
                    <sheets><sheet name="ประวัติการจับฉลาก" sheetId="1" r:id="rId1"/></sheets>
                </workbook>
                XML);
            $zip->addFromString('xl/_rels/workbook.xml.rels', <<<'XML'
                <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
                    <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
                </Relationships>
                XML);
            $zip->addFromString('xl/worksheets/sheet1.xml', $sheet);
            if (! $zip->close()) {
                throw new RuntimeException('Cannot save workbook.');
            }

            return $path;
        } catch (Throwable $error) {
            unlink($path);
            throw $error;
        }
    }

    private function worksheet(Activity $activity): string
    {
        $draws = $activity->draws()
            ->leftJoin('users', 'users.employee_id', '=', 'activity_draws.code')
            ->select(['code', 'users.name', 'card', 'label', 'drawnAt'])
            ->orderBy('activity_draws.id')
            ->cursor();

        $xml = <<<'XML'
            <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
                <cols>
                    <col min="1" max="1" width="18" customWidth="1"/>
                    <col min="2" max="2" width="35" customWidth="1"/>
                    <col min="3" max="3" width="18" customWidth="1"/>
                    <col min="4" max="4" width="35" customWidth="1"/>
                    <col min="5" max="5" width="24" customWidth="1"/>
                </cols>
                <sheetData>
            XML;
        $xml .= $this->row(['รหัสพนักงาน', 'ชื่อพนักงาน', 'หมายเลขฉลาก', 'ชื่อฉลาก', 'วันเวลาที่จับฉลาก']);
        foreach ($draws as $draw) {
            $xml .= $this->row([
                $draw->code,
                $draw->name ?? '',
                (int) $draw->card,
                $draw->label,
                Carbon::createFromTimestampMs($draw->drawnAt, 'Asia/Bangkok')->format('Y-m-d H:i:s'),
            ]);
        }

        return $xml.'</sheetData></worksheet>';
    }

    /** @param list<string|int> $values */
    private function row(array $values): string
    {
        $xml = '<row>';
        foreach ($values as $value) {
            if (is_int($value)) {
                $xml .= "<c><v>{$value}</v></c>";
            } else {
                $text = htmlspecialchars($value, ENT_XML1 | ENT_SUBSTITUTE | ENT_DISALLOWED, 'UTF-8');
                $xml .= '<c t="inlineStr"><is><t xml:space="preserve">'.$text.'</t></is></c>';
            }
        }

        return $xml.'</row>';
    }
}
