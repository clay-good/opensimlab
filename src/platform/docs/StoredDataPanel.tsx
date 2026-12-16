import { useEffect, useState } from 'react';
import { Button } from '@platform/ui';
import { t } from '@platform/i18n/messages';
import '@platform/i18n/messages-documents';
import { eraseAll, eraseOne, inventory, type StoredItemReport } from '@platform/offline/local-data';

function storedItems(): readonly StoredItemReport[] {
  // Reading the property itself throws where a browser blocks storage.
  try { return inventory(localStorage).filter((entry) => entry.present); } catch { return []; }
}

const size = (bytes: number): string => (bytes < 1024
  ? t('priv.device-bytes', { count: bytes })
  : t('priv.device-kilobytes', { size: (bytes / 1024).toFixed(1) }));

/**
 * The local data panel (platform/offline-pwa → Local Storage Is Small,
 * Inspectable, And Erasable).
 *
 * Storage is read after mounting, because the page hydrates markup that was
 * prerendered where there is none. `revision` changes when the page's own
 * practice-history controls have written, so the sizes here stay true. It
 * returns bare children so the reading column spaces them like the rest.
 */
export function StoredDataPanel({ revision, onErased }: {
  readonly revision: number;
  readonly onErased: () => void;
}) {
  const [items, setItems] = useState<readonly StoredItemReport[] | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => setItems(storedItems()), [revision]);

  const erased = (text: string) => {
    setItems(storedItems());
    setMessage(text);
    onErased();
  };

  return (
    <>
      <h2 id="stored-data">{t('priv.device-heading')}</h2>
      <p>{t('priv.device-intro')}</p>
      {items?.length === 0 && <p>{t('priv.device-empty')}</p>}
      {items !== null && items.length > 0 && (
        <>
          <table>
            <thead>
              <tr>
                <th>{t('priv.device-item')}</th>
                <th className="numeric">{t('priv.device-size')}</th>
                <th>{t('priv.device-control')}</th>
              </tr>
            </thead>
            <tbody>
              {items.map(({ item, bytes }) => (
                <tr key={item.key}>
                  <td>
                    <strong>{item.name}</strong>
                    <br />
                    <span className="field__hint">{item.purpose}</span>
                  </td>
                  <td className="numeric">{size(bytes)}</td>
                  <td>
                    <Button compact aria-label={t('priv.device-delete-named', { name: item.name })} onClick={() => {
                      if (!confirm(t('priv.device-delete-confirm', { name: item.name }))) return;
                      eraseOne(localStorage, item.key);
                      erased(t('priv.device-deleted', { name: item.name }));
                    }}>{t('priv.device-delete')}</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Button variant="danger" onClick={() => {
            if (!confirm(t('priv.device-delete-all-confirm'))) return;
            eraseAll(localStorage);
            erased(t('priv.device-deleted-all'));
          }}>{t('priv.device-delete-all')}</Button>
        </>
      )}
      <p role="status" className="field__hint">{message}</p>
    </>
  );
}
