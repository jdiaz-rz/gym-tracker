# Crea el proyecto de Xcode de los `.swift` de esta carpeta: unas pruebas que manejan la app por fuera, como una persona.
# Uso: ruby project.rb <carpeta donde queda>
require 'xcodeproj'

folder = File.expand_path(ARGV[0])
path = File.join(folder, 'Pruebas.xcodeproj')
project = Xcodeproj::Project.new(path)
target = project.new_target(:ui_test_bundle, 'Pruebas', :ios, '17.0', nil, :swift)
files = %w[Recorrido.swift Sistema.swift Copia.swift Voz.swift].map { |name| project.new_file(File.expand_path(name, __dir__)) }
target.add_file_references(files)
target.build_configurations.each do |config|
  config.build_settings.merge!(
    'PRODUCT_BUNDLE_IDENTIFIER' => 'fortka.pruebas',
    'PRODUCT_NAME' => 'Pruebas',
    'GENERATE_INFOPLIST_FILE' => 'YES',
    'SWIFT_VERSION' => '5.0',
    'TARGETED_DEVICE_FAMILY' => '1',
    'CODE_SIGN_STYLE' => 'Automatic',
    'CODE_SIGN_IDENTITY' => '-'
  )
end
project.save

scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target, false)
scheme.add_test_target(target)
scheme.save_as(path, 'Pruebas', true)
puts path
