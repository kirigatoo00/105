#!/usr/bin/env python3

import requests
import sys
from datetime import datetime
import json

class SMIWarRoomTester:
    def __init__(self, base_url="https://smi-scale-shield.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.passed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, validation_fn=None):
        """Run a single API test with optional response validation"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)

            success = response.status_code == expected_status
            
            if success:
                try:
                    response_data = response.json()
                    
                    # Run validation function if provided
                    if validation_fn:
                        validation_result = validation_fn(response_data)
                        if not validation_result['valid']:
                            success = False
                            print(f"❌ Failed - Validation Error: {validation_result['error']}")
                            self.failed_tests.append({
                                'test': name,
                                'endpoint': endpoint,
                                'issue': validation_result['error'],
                                'expected': 'Validation to pass',
                                'actual': validation_result['error']
                            })
                        else:
                            print(f"✅ Passed - Status: {response.status_code}")
                            if validation_result.get('info'):
                                print(f"   📋 {validation_result['info']}")
                            self.tests_passed += 1
                            self.passed_tests.append(name)
                    else:
                        print(f"✅ Passed - Status: {response.status_code}")
                        self.tests_passed += 1
                        self.passed_tests.append(name)
                    
                    return success, response_data
                    
                except ValueError:
                    print(f"❌ Failed - Invalid JSON response")
                    self.failed_tests.append({
                        'test': name,
                        'endpoint': endpoint,
                        'issue': 'Invalid JSON response',
                        'expected': 'Valid JSON',
                        'actual': 'Invalid JSON'
                    })
                    return False, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}")
                self.failed_tests.append({
                    'test': name,
                    'endpoint': endpoint,
                    'issue': f'HTTP {response.status_code}',
                    'expected': f'HTTP {expected_status}',
                    'actual': f'HTTP {response.status_code}'
                })

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                'test': name,
                'endpoint': endpoint,
                'issue': str(e),
                'expected': 'Successful request',
                'actual': f'Exception: {str(e)}'
            })
            return False, {}

        return success, {}

    def validate_war_room_response(self, data):
        """Validate war-room endpoint response for V4.7 requirements"""
        try:
            # Check for edge_audit with total_configs_tested >= 1300
            edge_audit = data.get('edge_audit', {})
            total_configs = edge_audit.get('total_configs_tested', 0)
            
            if total_configs < 1300:
                return {
                    'valid': False,
                    'error': f'total_configs_tested is {total_configs}, expected >= 1300 (V4.7 expanded configs)'
                }
            
            # Check for risk_config with required V4.7 values
            risk_config = data.get('risk_config', {})
            atr_sl_mult = risk_config.get('atr_sl_multiplier')
            override_conf = risk_config.get('override_min_confidence')
            
            if atr_sl_mult != 2.0:
                return {
                    'valid': False,
                    'error': f'atr_sl_multiplier is {atr_sl_mult}, expected 2.0'
                }
            
            if override_conf != 8.5:
                return {
                    'valid': False,
                    'error': f'override_min_confidence is {override_conf}, expected 8.5'
                }
            
            return {
                'valid': True,
                'info': f'Edge audit shows {total_configs} configs tested, risk config correct (ATR 2.0x, Override 8.5+)'
            }
            
        except Exception as e:
            return {
                'valid': False,
                'error': f'Validation exception: {str(e)}'
            }

    def validate_safety_verification(self, data):
        """Validate safety-verification endpoint response for V4.7.1 features"""
        try:
            all_compliant = data.get('all_systems_compliant')
            if not all_compliant:
                return {
                    'valid': False,
                    'error': 'all_systems_compliant is False, expected True'
                }
            
            # Check specific V4.7.1 safety checks
            v471_stability_scoring = data.get('v471_stability_scoring', {})
            v471_regime_layer = data.get('v471_regime_layer', {})
            v471_atr_adaptive_sizing = data.get('v471_atr_adaptive_sizing', {})
            v471_ml_confidence_filter = data.get('v471_ml_confidence_filter', {})
            v471_decision_log = data.get('v471_decision_log', {})
            
            # Check all V4.7.1 components are compliant
            v471_checks = [
                ('v471_stability_scoring', v471_stability_scoring.get('compliant')),
                ('v471_regime_layer', v471_regime_layer.get('compliant')),
                ('v471_atr_adaptive_sizing', v471_atr_adaptive_sizing.get('compliant')),
                ('v471_ml_confidence_filter', v471_ml_confidence_filter.get('compliant')),
                ('v471_decision_log', v471_decision_log.get('compliant')),
            ]
            
            non_compliant = [name for name, compliant in v471_checks if not compliant]
            if non_compliant:
                return {
                    'valid': False,
                    'error': f'V4.7.1 components not compliant: {", ".join(non_compliant)}'
                }
            
            return {
                'valid': True,
                'info': f'All V4.7.1 systems compliant: Stability Scoring, Regime Layer, ATR Sizing, ML Filter, Decision Log'
            }
            
        except Exception as e:
            return {
                'valid': False,
                'error': f'Safety validation exception: {str(e)}'
            }

    def validate_equity_curve(self, data):
        """Validate equity-curve endpoint response"""
        try:
            # Check for is_baseline field
            is_baseline = data.get('is_baseline')
            if is_baseline is None:
                return {
                    'valid': False,
                    'error': 'Missing is_baseline field in equity curve response'
                }
            
            # Check for data structure
            data_points = data.get('data_points', [])
            
            return {
                'valid': True,
                'info': f'Equity curve: is_baseline={is_baseline}, {len(data_points)} data points'
            }
            
        except Exception as e:
            return {
                'valid': False,
                'error': f'Equity curve validation exception: {str(e)}'
            }

    def validate_daily_digest(self, data):
        """Validate daily-digest endpoint response for V4.7.1"""
        try:
            # Check required fields for daily digest
            required_fields = ['period', 'net_pnl', 'executed_trades', 'regime_distribution', 'gate_block_breakdown', 'killswitch']
            missing_fields = [field for field in required_fields if field not in data]
            
            if missing_fields:
                return {
                    'valid': False,
                    'error': f'Missing required fields: {", ".join(missing_fields)}'
                }
            
            # Validate period is 24h
            if data.get('period') != '24h':
                return {
                    'valid': False,
                    'error': f'Expected period=24h, got {data.get("period")}'
                }
            
            return {
                'valid': True,
                'info': f'Daily digest: {data.get("executed_trades")} executed, P/L: ${data.get("net_pnl")}, period: {data.get("period")}'
            }
            
        except Exception as e:
            return {
                'valid': False,
                'error': f'Daily digest validation exception: {str(e)}'
            }

    def validate_decision_log(self, data):
        """Validate decision-log endpoint response for V4.7.1"""
        try:
            # Check required structure
            if 'logs' not in data:
                return {
                    'valid': False,
                    'error': 'Missing logs array in response'
                }
                
            if 'stats' not in data:
                return {
                    'valid': False,
                    'error': 'Missing stats object in response'
                }
            
            stats = data.get('stats', {})
            required_stats = ['total_evaluations', 'executed', 'blocked']
            missing_stats = [field for field in required_stats if field not in stats]
            
            if missing_stats:
                return {
                    'valid': False,
                    'error': f'Missing stats fields: {", ".join(missing_stats)}'
                }
            
            # Check for regime_distribution if available
            logs_count = len(data.get('logs', []))
            
            return {
                'valid': True,
                'info': f'Decision log: {logs_count} entries, {stats.get("total_evaluations")} evaluations, {stats.get("executed")} executed'
            }
            
        except Exception as e:
            return {
                'valid': False,
                'error': f'Decision log validation exception: {str(e)}'
            }
        """Validate killswitch endpoint response"""
        try:
            threshold_pct = data.get('threshold_pct')
            if threshold_pct != 3:
                return {
                    'valid': False,
                    'error': f'threshold_pct is {threshold_pct}, expected 3'
                }
            
            return {
                'valid': True,
                'info': f'Kill-switch threshold correctly set to {threshold_pct}%'
            }
            
        except Exception as e:
            return {
                'valid': False,
                'error': f'Kill-switch validation exception: {str(e)}'
            }

    def validate_killswitch(self, data):
        """Validate killswitch endpoint response"""
        try:
            threshold_pct = data.get('threshold_pct')
            if threshold_pct != 3:
                return {
                    'valid': False,
                    'error': f'threshold_pct is {threshold_pct}, expected 3'
                }
            
            return {
                'valid': True,
                'info': f'Kill-switch threshold correctly set to {threshold_pct}%'
            }
            
        except Exception as e:
            return {
                'valid': False,
                'error': f'Kill-switch validation exception: {str(e)}'
            }

    def validate_signals_array(self, data):
        """Validate signals response returns an array (even if empty)"""
        try:
            if not isinstance(data, list):
                return {"valid": False, "error": f"Expected array, got {type(data).__name__}"}
            
            # If array is not empty, check basic signal structure
            if len(data) > 0 and isinstance(data[0], dict):
                signal = data[0]
                # Check for some expected signal fields
                expected_fields = ["symbol", "direction", "entry_price"]
                for field in expected_fields:
                    if field not in signal:
                        return {"valid": False, "error": f"Signal missing field: {field}"}
            
            return {"valid": True, "info": f"Valid signals array with {len(data)} items"}
            
        except Exception as e:
            return {"valid": False, "error": f"Signals array validation exception: {str(e)}"}

    def validate_signals_stats(self, data):
        """Validate signals stats response has total_signals field"""
        try:
            if not isinstance(data, dict):
                return {"valid": False, "error": f"Expected dict, got {type(data).__name__}"}
            
            if "total_signals" not in data:
                return {"valid": False, "error": "Missing 'total_signals' field in response"}
            
            # Check if total_signals is a number
            if not isinstance(data["total_signals"], (int, float)):
                return {"valid": False, "error": f"total_signals should be a number, got {type(data['total_signals']).__name__}"}
            
            return {"valid": True, "info": f"Valid stats with total_signals: {data['total_signals']}"}
            
        except Exception as e:
            return {"valid": False, "error": f"Signals stats validation exception: {str(e)}"}

    def validate_full_analysis(self, data):
        """Validate full analysis response has price and score fields"""
        try:
            if not isinstance(data, dict):
                return {"valid": False, "error": f"Expected dict, got {type(data).__name__}"}
            
            if "price" not in data:
                return {"valid": False, "error": "Missing 'price' field in response"}
            
            if "score" not in data:
                return {"valid": False, "error": "Missing 'score' field in response"}
            
            # Validate price structure
            if not isinstance(data["price"], dict):
                return {"valid": False, "error": f"Price field should be dict, got {type(data['price']).__name__}"}
            
            # Validate score structure  
            if not isinstance(data["score"], dict):
                return {"valid": False, "error": f"Score field should be dict, got {type(data['score']).__name__}"}
            
            return {"valid": True, "info": f"Valid analysis with price and score fields"}
            
        except Exception as e:
            return {"valid": False, "error": f"Full analysis validation exception: {str(e)}"}

    def run_all_tests(self):
        """Run all V4.7.1 SMI pre-freeze robustness tests"""
        print("🚀 Starting SMI V4.7.1 Pre-Freeze Robustness Backend Tests")
        print("=" * 70)

        # Test 1: GET /api/war-room with edge_audit validation
        self.run_test(
            "War Room - Edge Audit (>= 1300 configs)",
            "GET",
            "war-room",
            200,
            validation_fn=self.validate_war_room_response
        )

        # Test 2: GET /api/war-room/safety-verification (V4.7.1 features)
        self.run_test(
            "Safety Verification - V4.7.1 All Systems Compliant",
            "GET", 
            "war-room/safety-verification",
            200,
            validation_fn=self.validate_safety_verification
        )

        # Test 3: GET /api/war-room/daily-digest (V4.7.1 new feature)
        self.run_test(
            "Daily Digest - 24h Performance Panel",
            "GET",
            "war-room/daily-digest", 
            200,
            validation_fn=self.validate_daily_digest
        )

        # Test 4: GET /api/war-room/decision-log (V4.7.1 new feature)
        self.run_test(
            "Decision Log - MongoDB Observability Layer",
            "GET",
            "war-room/decision-log",
            200,
            validation_fn=self.validate_decision_log
        )

        # Test 5: GET /api/war-room/equity-curve
        self.run_test(
            "Equity Curve - Structure with is_baseline",
            "GET",
            "war-room/equity-curve", 
            200,
            validation_fn=self.validate_equity_curve
        )

        # Test 6: GET /api/war-room/killswitch
        self.run_test(
            "Kill-Switch Status - 3% threshold",
            "GET",
            "war-room/killswitch",
            200,
            validation_fn=self.validate_killswitch
        )

        # ========== SIGNALS API TESTS (Bug Fix Verification) ==========
        print("\n" + "=" * 70)
        print("🚨 SIGNALS API TESTS (Bug Fix Verification)")
        print("=" * 70)

        # Test 7: GET /api/analysis/signals/BTCUSDT returns an array (even if empty)
        self.run_test(
            "Signals BTCUSDT Analysis - Array Response",
            "GET",
            "analysis/signals/BTCUSDT",
            200,
            validation_fn=self.validate_signals_array
        )

        # Test 8: GET /api/analysis/signals/ETHUSDT returns an array (even if empty)  
        self.run_test(
            "Signals ETHUSDT Analysis - Array Response",
            "GET", 
            "analysis/signals/ETHUSDT",
            200,
            validation_fn=self.validate_signals_array
        )

        # Test 9: GET /api/signals/history?symbol=BTCUSDT&limit=5 returns an array
        self.run_test(
            "Signals History BTCUSDT - Array Response",
            "GET",
            "signals/history?symbol=BTCUSDT&limit=5", 
            200,
            validation_fn=self.validate_signals_array
        )

        # Test 10: GET /api/signals/stats returns object with total_signals field
        self.run_test(
            "Signals Stats - total_signals Field",
            "GET",
            "signals/stats",
            200, 
            validation_fn=self.validate_signals_stats
        )

        # Test 11: GET /api/analysis/full/BTCUSDT returns object with price and score fields
        self.run_test(
            "Full Analysis BTCUSDT - price and score fields",
            "GET",
            "analysis/full/BTCUSDT",
            200,
            validation_fn=self.validate_full_analysis
        )

        # Print summary
        print("\n" + "=" * 70)
        print(f"📊 V4.7.1 Test Summary: {self.tests_passed}/{self.tests_run} passed")
        
        if self.failed_tests:
            print(f"\n❌ Failed Tests ({len(self.failed_tests)}):")
            for i, test in enumerate(self.failed_tests, 1):
                print(f"   {i}. {test['test']}")
                print(f"      Endpoint: {test['endpoint']}")
                print(f"      Issue: {test['issue']}")
                print(f"      Expected: {test['expected']}")
                print(f"      Actual: {test['actual']}")
        
        if self.passed_tests:
            print(f"\n✅ Passed Tests ({len(self.passed_tests)}):")
            for i, test in enumerate(self.passed_tests, 1):
                print(f"   {i}. {test}")

        return self.tests_passed == self.tests_run

def main():
    """Main test execution"""
    tester = SMIWarRoomTester()
    success = tester.run_all_tests()
    
    # Export results for test report
    results = {
        'timestamp': datetime.now().isoformat(),
        'tests_run': tester.tests_run,
        'tests_passed': tester.tests_passed,
        'success_rate': (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0,
        'failed_tests': tester.failed_tests,
        'passed_tests': tester.passed_tests
    }
    
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    print(f"\n💾 Results saved to backend_test_results.json")
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())