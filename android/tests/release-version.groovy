// Runs under :app:verifyUnifiedReleaseVersion or groovy.ui.GroovyMain <script> <helper>.
def parser = binding.hasVariable('releaseVersionParser')
        ? binding.getVariable('releaseVersionParser')
        : new GroovyClassLoader(getClass().classLoader).parseClass(new File(args[0]))

def cases = [
        '0.0.1': 1,
        '0.1.1': 1001,
        '0.10.8': 10008,
        '0.10.999': 10999,
        '0.11.0': 11000,
        '0.999.999': 999999,
        '1.0.0': 1000000,
        '2099.999.999': 2099999999,
        '2100.0.0': 2100000000
]
cases.each { version, code ->
    def result = parser.parse(version)
    assert result.name == version
    assert result.code instanceof Integer
    assert result.code == code
}
// Upgrade from published Android 0.1.1 (versionCode 2) must remain installable.
assert parser.parse('0.10.8').code > 2
assert parser.parse('0.11.0').code > parser.parse('0.10.999').code
assert parser.parse('1.0.0').code > parser.parse('0.999.999').code

def invalid = [null, 10008, '', '0.0.0', 'v0.10.8', '0.10', '0.10.8.1', '0.10.8-preview',
        '0.10.8+build', '00.10.8', '0.010.8', '0.10.08', '0.1000.0', '0.0.1000',
        '-1.0.0', '2100.0.1', '2101.0.0', '999999999999999999999999999.0.0', '0.10.8\n']
invalid.each { version ->
    try {
        parser.parse(version)
        assert false: "Accepted invalid version: ${version}"
    } catch (IllegalArgumentException expected) { }
}
println "Unified release version: ${cases.size()} valid identities, ${invalid.size()} invalid identities and upgrade boundaries passed"
