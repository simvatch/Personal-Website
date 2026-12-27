(function () {
  var DONE = 'www-progress-moved'
  var STAGED = 'www-progress-staged'
  if (location.hostname !== 'simonavatcheva.com') return

  try {
    var staged = localStorage.getItem(STAGED)
    if (staged) {
      localStorage.removeItem(STAGED)
      var saved = JSON.parse(staged)
      Object.keys(saved).forEach(function (key) {
        localStorage.setItem(key, saved[key])
      })
      localStorage.setItem(DONE, '1')
      return
    }
    if (localStorage.getItem(DONE)) return

    var existing = Object.keys(localStorage)
    var origin = location.protocol + '//www.simonavatcheva.com'
    var frame = document.createElement('iframe')
    frame.hidden = true
    frame.src = origin + '/keep-progress-frame.html'

    addEventListener('message', function receive(event) {
      if (event.origin !== origin || event.source !== frame.contentWindow) return
      if (!event.data || event.data.type !== 'www-progress') return
      removeEventListener('message', receive)
      frame.remove()

      var missing = {}
      Object.keys(event.data.items).forEach(function (key) {
        if (existing.indexOf(key) === -1) missing[key] = event.data.items[key]
      })
      try {
        if (!Object.keys(missing).length) {
          localStorage.setItem(DONE, '1')
          return
        }
        localStorage.setItem(STAGED, JSON.stringify(missing))
        location.reload()
      } catch {
        return
      }
    })

    addEventListener('DOMContentLoaded', function () {
      document.body.appendChild(frame)
    })
  } catch {
    return
  }
})()
