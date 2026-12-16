import { describe, expect, it } from 'vitest'
import { canSwitchPower, toPlayer } from './media'
import { hasStarted, isCurrentTrack, playPlaylistCall, speakerIcon, type Track } from './music'

const track: Track = { title: 'The Example Band - Morning light', id: 'provider://track/1', type: 'track', thumb: null }
const player = (state: string, title: string) => toPlayer('media_player.speakers', { entity_id: 'media_player.speakers', state, attributes: { media_title: title } } as any)

describe('music', () => {
  it('draws a speaker as chosen in paddock.yaml, otherwise one box, or two for a group', () => {
    expect(speakerIcon({})).toBe('speaker')
    expect(speakerIcon({ members: ['media_player.second'] })).toBe('speaker_group')
    expect(speakerIcon({ members: ['media_player.second'], icon: 'round_speaker_pair' })).toBe('round_speaker_pair')
    expect(speakerIcon({ icon: 'tv' })).toBe('tv')
  })

  it('recognises the playing track by its title, with or without the artist in front', () => {
    expect(isCurrentTrack(track, player('playing', 'Morning light'))).toBe(true)
    expect(isCurrentTrack(track, player('playing', 'Another song'))).toBe(false)
  })

  it('a track has started when the speaker plays it or is paused on it', () => {
    expect(hasStarted(track, player('playing', 'Morning light'))).toBe(true)
    expect(hasStarted(track, player('paused', 'Morning light'))).toBe(true)
  })

  it('a track left idle in the queue, or another track, has not started', () => {
    expect(hasStarted(track, player('idle', 'Morning light'))).toBe(false)
    expect(hasStarted(track, player('playing', 'Another song'))).toBe(false)
    expect(hasStarted(track, player('off', ''))).toBe(false)
  })

  it('a playlist has started whatever its first track is (shuffle), but only once something plays', () => {
    expect(hasStarted(null, player('playing', 'Another song'))).toBe(true)
    expect(hasStarted(null, player('idle', 'Another song'))).toBe(false)
    expect(hasStarted(null, player('playing', ''))).toBe(false)
  })

  it('plays a playlist as one item, replacing the queue', () => {
    expect(playPlaylistCall('media_player.speakers', 'library://playlist/1')).toEqual({
      domain: 'music_assistant',
      service: 'play_media',
      target: 'media_player.speakers',
      data: { media_id: 'library://playlist/1', media_type: 'playlist', enqueue: 'replace' },
    })
  })

  it('plays a playlist from the chosen track, still as one item', () => {
    expect(playPlaylistCall('media_player.speakers', 'library://playlist/1', track).data).toEqual({
      media_id: 'library://playlist/1',
      media_type: 'playlist',
      enqueue: 'replace',
      start_item: 'provider://track/1',
    })
  })

  it('offers the power switch only when the speaker can be turned on or off', () => {
    const speaker = (state: string, supported_features?: number) => toPlayer('media_player.speakers', { entity_id: 'media_player.speakers', state, attributes: { supported_features } } as any)
    expect(canSwitchPower(speaker('playing', 256))).toBe(true)
    expect(canSwitchPower(speaker('playing', 128))).toBe(false)
    expect(canSwitchPower(speaker('off', 128))).toBe(true)
    expect(canSwitchPower(speaker('off', 256))).toBe(false)
    expect(canSwitchPower(speaker('idle', 4))).toBe(false)
    expect(canSwitchPower(speaker('idle'))).toBe(false)
  })
})
