import { useEffect, useState } from 'react';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import type { FilamentInventar, FilamentVerwendung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Package, AlertCircle, CheckCircle, Clock, PlusCircle } from 'lucide-react';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

// Erweiterte Interfaces für UI-Daten mit aufgelösten Referenzen
interface AusleiheMitDetails extends FilamentVerwendung {
  filamentDetails?: FilamentInventar;
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State für Daten
  const [inventar, setInventar] = useState<FilamentInventar[]>([]);
  const [verwendungen, setVerwendungen] = useState<AusleiheMitDetails[]>([]);

  // Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    filament_auswahl: '',
    name_ausleiher: ''
  });

  // Daten laden
  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setError(null);

      // Parallel laden
      const [inventarData, verwendungData] = await Promise.all([
        LivingAppsService.getFilamentInventar(),
        LivingAppsService.getFilamentVerwendung()
      ]);

      // Verwendungen mit Filament-Details anreichern
      const verwendungenMitDetails: AusleiheMitDetails[] = verwendungData.map(v => {
        const filamentId = extractRecordId(v.fields.filament_referenz);
        const filamentDetails = filamentId
          ? inventarData.find(i => i.record_id === filamentId)
          : undefined;

        return {
          ...v,
          filamentDetails
        };
      });

      setInventar(inventarData);
      setVerwendungen(verwendungenMitDetails);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler beim Laden der Daten');
      console.error('Dashboard Load Error:', err);
    } finally {
      setLoading(false);
    }
  }

  // KPI-Berechnungen
  const gesamtSpulen = inventar.reduce((sum, item) => sum + (item.fields.anzahl_spulen || 0), 0);

  const aktiveAusleihen = verwendungen.filter(v => v.fields.status === 'ausgeliehen');
  const anzahlAusgeliehen = aktiveAusleihen.length;

  const verfuegbar = gesamtSpulen - anzahlAusgeliehen;

  // Formular Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.filament_auswahl || !formData.name_ausleiher) {
      alert('Bitte fülle alle Felder aus');
      return;
    }

    try {
      setSubmitting(true);

      // 1. Checkout-Eintrag erstellen
      await LivingAppsService.createSpuleAuscheckenEntry({
        filament_auswahl: createRecordUrl(APP_IDS.FILAMENT_INVENTAR, formData.filament_auswahl),
        name_ausleiher: formData.name_ausleiher
      });

      // 2. Verwendungs-Eintrag erstellen
      const now = new Date();
      const ausleihdatum = format(now, "yyyy-MM-dd'T'HH:mm"); // YYYY-MM-DDTHH:MM Format!

      await LivingAppsService.createFilamentVerwendungEntry({
        filament_referenz: createRecordUrl(APP_IDS.FILAMENT_INVENTAR, formData.filament_auswahl),
        ausleihende_person: formData.name_ausleiher,
        ausleihdatum,
        status: 'ausgeliehen'
      });

      // 3. Anzahl im Inventar reduzieren
      const filament = inventar.find(f => f.record_id === formData.filament_auswahl);
      if (filament && (filament.fields.anzahl_spulen || 0) > 0) {
        await LivingAppsService.updateFilamentInventarEntry(
          formData.filament_auswahl,
          { anzahl_spulen: (filament.fields.anzahl_spulen || 1) - 1 }
        );
      }

      // Erfolg: Dialog schließen, Formular zurücksetzen, Daten neu laden
      setDialogOpen(false);
      setFormData({ filament_auswahl: '', name_ausleiher: '' });
      await loadData();

    } catch (err) {
      alert('Fehler beim Ausleihen: ' + (err instanceof Error ? err.message : 'Unbekannter Fehler'));
      console.error('Ausleihen Error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // Loading State
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Lade Dashboard...</p>
        </div>
      </div>
    );
  }

  // Error State
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              Fehler
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4">{error}</p>
            <Button onClick={loadData}>Erneut versuchen</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">3D-Druck Labor</h1>
            <p className="text-muted-foreground">Filament Inventarverwaltung</p>
          </div>

          {/* Hauptaktion: Spule ausleihen */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="gap-2">
                <PlusCircle className="h-5 w-5" />
                Spule ausleihen
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Spule ausleihen</DialogTitle>
                <DialogDescription>
                  Wähle ein Filament aus dem Inventar und trage deinen Namen ein.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="filament">Filament</Label>
                  <Select
                    value={formData.filament_auswahl}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, filament_auswahl: value }))}
                  >
                    <SelectTrigger id="filament">
                      <SelectValue placeholder="Filament auswählen..." />
                    </SelectTrigger>
                    <SelectContent>
                      {inventar
                        .filter(f => (f.fields.anzahl_spulen || 0) > 0)
                        .map(f => (
                          <SelectItem key={f.record_id} value={f.record_id}>
                            {f.fields.material} - {f.fields.farbe} ({f.fields.anzahl_spulen} verfügbar)
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="name">Dein Name</Label>
                  <Input
                    id="name"
                    placeholder="Max Mustermann"
                    value={formData.name_ausleiher}
                    onChange={(e) => setFormData(prev => ({ ...prev, name_ausleiher: e.target.value }))}
                    required
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Abbrechen
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Wird ausgeliehen...
                      </>
                    ) : (
                      'Ausleihen'
                    )}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Gesamtbestand
              </CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{gesamtSpulen}</div>
              <p className="text-xs text-muted-foreground mt-1">Spulen insgesamt</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Ausgeliehen
              </CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-600">{anzahlAusgeliehen}</div>
              <p className="text-xs text-muted-foreground mt-1">Derzeit im Einsatz</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Verfügbar
              </CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{verfuegbar}</div>
              <p className="text-xs text-muted-foreground mt-1">Sofort einsetzbar</p>
            </CardContent>
          </Card>
        </div>

        {/* Aktive Ausleihen */}
        <Card>
          <CardHeader>
            <CardTitle>Aktive Ausleihen</CardTitle>
          </CardHeader>
          <CardContent>
            {aktiveAusleihen.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>Keine aktiven Ausleihen</p>
                <p className="text-sm">Alle Spulen sind zurückgegeben</p>
              </div>
            ) : (
              <div className="space-y-4">
                {aktiveAusleihen.map(ausleihe => (
                  <div key={ausleihe.record_id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="font-medium">{ausleihe.fields.ausleihende_person}</div>
                      {ausleihe.filamentDetails && (
                        <div className="text-sm text-muted-foreground mt-1">
                          {ausleihe.filamentDetails.fields.material} - {ausleihe.filamentDetails.fields.farbe}
                          {ausleihe.filamentDetails.fields.hersteller &&
                            ` (${ausleihe.filamentDetails.fields.hersteller})`
                          }
                        </div>
                      )}
                      {ausleihe.fields.ausleihdatum && (
                        <div className="text-xs text-muted-foreground mt-1">
                          Ausgeliehen: {format(new Date(ausleihe.fields.ausleihdatum), 'dd.MM.yyyy HH:mm', { locale: de })}
                        </div>
                      )}
                    </div>
                    <Badge variant="outline" className="ml-4">
                      <Clock className="h-3 w-3 mr-1" />
                      Ausgeliehen
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Inventar-Übersicht */}
        <Card>
          <CardHeader>
            <CardTitle>Inventar-Übersicht</CardTitle>
          </CardHeader>
          <CardContent>
            {inventar.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Package className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>Kein Inventar vorhanden</p>
                <p className="text-sm">Füge Filamente über Living Apps hinzu</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {inventar.map(item => (
                  <div key={item.record_id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="font-medium">{item.fields.material}</div>
                        <div className="text-sm text-muted-foreground">{item.fields.farbe}</div>
                      </div>
                      <Badge variant={(item.fields.anzahl_spulen || 0) > 0 ? 'default' : 'secondary'}>
                        {item.fields.anzahl_spulen || 0} Spulen
                      </Badge>
                    </div>
                    {item.fields.hersteller && (
                      <div className="text-xs text-muted-foreground mt-2">
                        Hersteller: {item.fields.hersteller}
                      </div>
                    )}
                    {item.fields.notizen && (
                      <div className="text-xs text-muted-foreground mt-2 border-t pt-2">
                        {item.fields.notizen}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
