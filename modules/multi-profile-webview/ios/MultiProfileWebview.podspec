Pod::Spec.new do |s|
  s.name           = 'MultiProfileWebview'
  s.version        = '1.0.0'
  s.summary        = 'Multi-Profile isolated WebKit and WebView module'
  s.description    = 'Multi-Profile isolated WebKit and WebView module for Agents Lab'
  s.author         = 'Agents Lab'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
