Pod::Spec.new do |s|
  s.name           = 'WidgetArt'
  s.version        = '1.0.0'
  s.summary        = 'Pinta los dibujos de los widgets'
  s.author         = 'Fortka'
  s.homepage       = 'https://github.com/jdiaz-rz/gym-tracker'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
