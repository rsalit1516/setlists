import { Fragment } from 'react'
import { Document, Page, View, Text, StyleSheet } from '@react-pdf/renderer'
import { splitLongWord, toPdfText } from '@/lib/pdf/pdf-text'
import type { PrintLayout } from '@/lib/setlist-print'

const styles = StyleSheet.create({
  page: {
    padding: 18,
    fontFamily: 'Helvetica',
  },
  header: {
    textAlign: 'center',
    marginBottom: 14,
  },
  venue: {
    fontSize: 34,
    fontFamily: 'Helvetica-Bold',
    lineHeight: 1.1,
  },
  date: {
    fontSize: 22,
    marginTop: 6,
  },
  columns: {
    flexDirection: 'row',
    gap: 18,
    alignItems: 'flex-start',
  },
  // Equal-height columns: a column that ends early is otherwise dropped from the next page, and
  // the ones still running slide into its place.
  columnsWithNotes: {
    alignItems: 'stretch',
  },
  column: {
    flex: 1,
  },
  soundcheckBlock: {
    marginBottom: 11,
  },
  setBlock: {
    marginBottom: 7,
  },
  encoreBlock: {
    marginTop: 9,
  },
  secLabel: {
    fontSize: 14,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    borderBottomWidth: 2,
    borderBottomColor: '#000',
    paddingBottom: 1,
    marginBottom: 3,
  },
  secLabelSm: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    borderBottomWidth: 1.5,
    borderBottomColor: '#000',
    paddingBottom: 1,
    marginBottom: 3,
  },
  song: {
    fontSize: 20,
    lineHeight: 1.25,
    flexDirection: 'row',
    gap: 4,
  },
  songSm: {
    fontSize: 18,
    lineHeight: 1.25,
    flexDirection: 'row',
    gap: 4,
  },
  num: {
    minWidth: 24,
    textAlign: 'right',
    color: '#555',
  },
  numSm: {
    minWidth: 20,
    textAlign: 'right',
    color: '#555',
  },
  key: {
    marginLeft: 'auto',
    color: '#555',
    fontSize: 14,
    paddingLeft: 4,
  },
  notes: {
    fontSize: 12,
    lineHeight: 1.25,
    paddingLeft: 28,
    marginBottom: 4,
  },
  notesSm: {
    fontSize: 12,
    lineHeight: 1.25,
    paddingLeft: 24,
    marginBottom: 4,
  },
})

function Notes({ text, small = false }: { text: string; small?: boolean }) {
  return (
    <Text style={small ? styles.notesSm : styles.notes} hyphenationCallback={splitLongWord}>
      {toPdfText(text)}
    </Text>
  )
}

export type GigSetlistPdfProps = {
  venueName: string
  date: string
  layout: PrintLayout
  showNotes?: boolean
}

export function GigSetlistPdf({ venueName, date, layout, showNotes = false }: GigSetlistPdfProps) {
  return (
    <Document>
      <Page size="LETTER" orientation="landscape" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.venue}>{venueName}</Text>
          <Text style={styles.date}>{date}</Text>
        </View>

        <View style={showNotes ? [styles.columns, styles.columnsWithNotes] : styles.columns}>
          {layout.columns.map((column, colIndex) => {
            const isFirst = colIndex === 0
            const isLast = colIndex === layout.columns.length - 1

            return (
              <View key={column.label} style={styles.column}>
                {isFirst && layout.soundcheck.length > 0 && (
                  <View style={styles.soundcheckBlock}>
                    <Text style={styles.secLabelSm}>Soundcheck</Text>
                    {layout.soundcheck.map((song) => (
                      <Fragment key={song.displayNumber}>
                        <View minPresenceAhead={showNotes && song.notes ? 20 : undefined} style={styles.songSm}>
                          <Text style={styles.numSm}>{song.displayNumber}.</Text>
                          <Text>{song.title}</Text>
                        </View>
                        {showNotes && song.notes && <Notes text={song.notes} small />}
                      </Fragment>
                    ))}
                  </View>
                )}

                <View style={styles.setBlock}>
                  <Text style={styles.secLabel}>{column.label}</Text>
                  {column.songs.map((song) => (
                    <Fragment key={song.displayNumber}>
                      <View minPresenceAhead={showNotes && song.notes ? 20 : undefined} style={styles.song}>
                        <Text style={styles.num}>{song.displayNumber}.</Text>
                        <Text>{song.title}</Text>
                        {song.key && <Text style={styles.key}>{song.key}</Text>}
                      </View>
                      {showNotes && song.notes && <Notes text={song.notes} />}
                    </Fragment>
                  ))}
                </View>

                {isLast && layout.encore.length > 0 && (
                  <View style={styles.encoreBlock}>
                    <Text style={styles.secLabel}>Encore</Text>
                    {layout.encore.map((song) => (
                      <Fragment key={song.displayNumber}>
                        <View minPresenceAhead={showNotes && song.notes ? 20 : undefined} style={styles.song}>
                          <Text style={styles.num}>{song.displayNumber}.</Text>
                          <Text>{song.title}</Text>
                        </View>
                        {showNotes && song.notes && <Notes text={song.notes} />}
                      </Fragment>
                    ))}
                  </View>
                )}
              </View>
            )
          })}
        </View>
      </Page>
    </Document>
  )
}
