import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, CalendarRange, Search } from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import { Badge, Button, Card, Input, PageHeader, Select } from '@/components/ui';
import {
  MonthlyTimelinePlanner,
  formatMonthDisplay,
  getSavedTimelineCount,
} from '@/components/MonthlyTimelinePlanner';

export const TimelinePage: React.FC = () => {
  const { db, canAccessClient } = useAgency();
  const { clientId: routeClientId } = useParams<{ clientId?: string }>();
  const navigate = useNavigate();

  const [monthKey, setMonthKey] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [search, setSearch] = useState('');

  const accessibleClients = useMemo(
    () => db.clients.filter((c) => canAccessClient(c.id)),
    [db.clients, canAccessClient]
  );

  // =========================================================================
  // LEVEL 1: BRAND HUB (/timeline) — Choose a Client Brand clearly
  // =========================================================================
  if (!routeClientId) {
    const filteredClients = accessibleClients.filter((c) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        c.brandName.toLowerCase().includes(q) ||
        c.companyName.toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-6">
        <PageHeader
          title="แพลน Timeline รายเดือน"
          description="เลือกแบรนด์ลูกค้าเพื่อวางแผนคอนเทนต์และงานรายเดือนแบบ Gantt Timeline พร้อมพิมพ์ A4 แนวนอน"
          actions={
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-52">
                <Search className="w-3.5 h-3.5 text-[#706C84] absolute left-3 top-2.5" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ค้นหาแบรนด์ลูกค้า..."
                  className="pl-8"
                />
              </div>
              <Input
                type="month"
                value={monthKey}
                onChange={(e) => setMonthKey(e.target.value)}
                className="w-full sm:w-40"
              />
            </div>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredClients.map((client) => {
            const savedCount = getSavedTimelineCount(client.id, monthKey);
            const artworksInMonth = db.artworks.filter(
              (a) =>
                a.clientId === client.id &&
                (a.monthKey === monthKey || a.deadline.startsWith(monthKey))
            ).length;
            const contentsInMonth = db.contentItems.filter(
              (item) => item.clientId === client.id && item.publishDate.startsWith(monthKey)
            ).length;

            return (
              <Card
                key={client.id}
                onClick={() => navigate(`/timeline/${client.id}`)}
                className="p-5 hover:border-[#402D7F] hover:shadow-soft-md transition-all cursor-pointer flex flex-col justify-between gap-4 group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {client.logoUrl ? (
                      <img
                        src={client.logoUrl}
                        alt={client.brandName}
                        className="w-11 h-11 rounded-[12px] object-cover border border-[#ECE9F3] shrink-0"
                      />
                    ) : (
                      <div
                        style={{ backgroundColor: client.logoColor }}
                        className="w-11 h-11 rounded-[12px] text-white font-bold text-[15px] flex items-center justify-center shrink-0 shadow-soft"
                      >
                        {client.brandName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="text-[15.5px] font-bold text-[#28243A] group-hover:text-[#312166] truncate">
                        {client.brandName}
                      </h2>
                      <p className="text-[12px] text-[#5E5A72] truncate">{client.companyName}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#706C84] group-hover:text-[#402D7F] shrink-0 transition-colors" />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {client.serviceTypes.slice(0, 3).map((sv) => (
                    <Badge key={sv} tone="purple" className="text-[10.5px]">
                      {sv}
                    </Badge>
                  ))}
                  {client.serviceTypes.length > 3 && (
                    <Badge tone="neutral" className="text-[10.5px]">
                      +{client.serviceTypes.length - 3}
                    </Badge>
                  )}
                </div>

                <div className="pt-3 border-t border-[#F1EEF7] flex items-center justify-between text-[12px]">
                  <span className="text-[#5E5A72] flex items-center gap-1.5">
                    <CalendarRange className="w-3.5 h-3.5 text-[#402D7F]" />
                    {formatMonthDisplay(monthKey)}
                  </span>
                  <span className="font-semibold text-[#312166]">
                    {savedCount > 0
                      ? `${savedCount} รายการในแผน`
                      : artworksInMonth + contentsInMonth > 0
                      ? `มีงาน ${artworksInMonth + contentsInMonth} ชิ้นพร้อมดึง`
                      : 'เปิดวางแผน →'}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>

        {filteredClients.length === 0 && (
          <Card className="p-10 text-center text-[13px] text-[#706C84]">
            ไม่พบแบรนด์ลูกค้าที่ค้นหา
          </Card>
        )}
      </div>
    );
  }

  // =========================================================================
  // LEVEL 2: DEDICATED PER-BRAND TIMELINE WORKSPACE (/timeline/:clientId)
  // =========================================================================
  const activeClient = accessibleClients.find((c) => c.id === routeClientId);

  if (!activeClient) {
    return (
      <Card className="p-10 text-center space-y-3">
        <p className="text-[14px] font-semibold text-[#28243A]">ไม่พบข้อมูลแบรนด์ลูกค้านี้</p>
        <Button variant="outline" onClick={() => navigate('/timeline')}>
          <ArrowLeft className="w-4 h-4" /> กลับหน้าเลือกแบรนด์
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Brand Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="outline" size="sm" onClick={() => navigate('/timeline')}>
            <ArrowLeft className="w-4 h-4" /> กลับหน้าเลือกแบรนด์
          </Button>
          <div className="flex items-center gap-2.5 min-w-0">
            {activeClient.logoUrl ? (
              <img
                src={activeClient.logoUrl}
                alt={activeClient.brandName}
                className="w-9 h-9 rounded-[10px] object-cover border border-[#ECE9F3]"
              />
            ) : (
              <div
                style={{ backgroundColor: activeClient.logoColor }}
                className="w-9 h-9 rounded-[10px] text-white font-bold text-[13px] flex items-center justify-center shrink-0"
              >
                {activeClient.brandName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-[18px] font-bold text-[#28243A] truncate">
                แพลน Timeline · {activeClient.brandName}
              </h1>
              <p className="text-[12px] text-[#5E5A72] truncate">{activeClient.companyName}</p>
            </div>
          </div>
        </div>

        {/* Quick switch to another client brand */}
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-[#5E5A72] hidden sm:inline">สลับแบรนด์:</span>
          <Select
            value={activeClient.id}
            onChange={(e) => navigate(`/timeline/${e.target.value}`)}
            className="w-full sm:w-48 bg-white"
          >
            {accessibleClients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.brandName}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <MonthlyTimelinePlanner
        clientId={activeClient.id}
        monthKey={monthKey}
        onMonthChange={setMonthKey}
      />
    </div>
  );
};
