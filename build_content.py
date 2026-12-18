import json, pathlib
root=pathlib.Path(__file__).resolve().parent/'dist'
stages=[];tasks=[]
def stage(id,title,tag,desc,goal,lesson,example):
 stages.append(dict(id=id,title=title,tag=tag,description=desc,goal=goal,lesson=lesson,example=example))
def check(id,s,title,prompt,starter,solution,checks,explain,type='code',added=None):
 # A Check exercise is done without help: no hints, and it counts towards Retained.
 # added: the day an exercise joined a chapter that was already published. A learner who had
 # finished that chapter before then keeps it finished, and sees the new step marked New.
 code(id,s,title,prompt,starter,solution,checks,[],type=type,check=True,explanation=explain,**({'added':added} if added else {}))
def code(id,s,title,prompt,starter,solution,checks,hints,**kw):
 tasks.append(dict(id=id,stage=s,type=kw.pop('type','code'),title=title,prompt=prompt,starter=starter,solution=solution,checks=[dict(label=a,expr=b) for a,b in checks],hints=hints,**kw))
def predict(id,s,title,prompt,source,choices,answer,explain,why=None):
 # why: one authored hint per choice, None for the answer. Shown after a wrong answer.
 tasks.append(dict(id=id,stage=s,type='predict',title=title,prompt=prompt,source=source,choices=choices,answer=answer,explanation=explain,hints=['Trace one line at a time. Write down each variable after it changes.'],**({'choiceHints':why} if why else {})))
def parsons(id,s,title,prompt,lines,explain):
 tasks.append(dict(id=id,stage=s,type='parsons',title=title,prompt=prompt,lines=lines,explanation=explain,hints=['Start the count before the loop, and print it once, after the loop.']))
stage('basics','Before you code','Start here','What a program is, how to run one and how to read an error message.','Run a line of code, change it and fix an error.',
'A program is a list of instructions for a computer. print shows something as output. Text goes inside quote marks. When Python can’t follow an instruction, it shows an error message: start with its last line.',
'print("Hello")\nprint(7 * 2)')
check('b-check-ready','basics','Ready','Write one line of code that prints exactly: Ready to start','# Write your line below\n','print("Ready to start")',[('Prints "Ready to start"','printed == "Ready to start\\n"')],'print shows the text between the quote marks. The quote marks themselves aren’t printed.')
check('b-check-greeting','basics','Fix the greeting','This line stops with an error. Fix it so it prints Good morning.','print("Good morning)\n','print("Good morning")',[('Prints "Good morning"','printed == "Good morning\\n"')],'The text needed a closing quote mark, so Python knew where it ended.',type='debug')
check('b-check-hours','basics','Two lines','Write two lines. The first prints Hours in a week. The second uses * to work out 7 × 24 and prints the answer.','# Write your two lines below\n','print("Hours in a week")\nprint(7 * 24)',[('First line is "Hours in a week"','printed.splitlines()[:1] == ["Hours in a week"]'),('Second line is 168','printed.splitlines()[1:2] == ["168"]')],'Python runs lines from top to bottom, so the label comes first. 7 * 24 is worked out before it’s printed.')
stage('values','Values & text','Foundations','Give data a name. Make numbers and strings do useful work.','Calculate and format a value without a template.',
'A variable is a name attached to a value. Python distinguishes text (str), whole numbers (int), decimal numbers (float) and truth values (bool). Assignment (=) changes a binding; equality (==) asks a question. Convert numeric text before arithmetic. An f-string inserts expressions into text.',
'places = "8"\nprice = 4.50\ntotal = int(places) * price\nlabel = f"Total: £{total:.2f}"\nprint(label)')
predict('v-trace','values','The name moved','What is printed? Resist running it first.','waiting = 12\nprevious = waiting\nwaiting = waiting + 3\nprint(previous, waiting)',['15 15','12 15','12 12'],1,'previous still refers to 12. Rebinding waiting does not rebind previous.',why=['previous got its value before waiting changed. Does changing waiting later also change previous?', None, 'Look at line 3 again. Does waiting keep its first value after that line runs?'])
code('v-rate','values','A useful first calculation','The variables total and late are supplied. Set percentage to the percentage of pathways that are late. Here total is positive. Do not round it.','total = 240\nlate = 60\n# Set percentage below\n','percentage = late / total * 100',[('60 out of 240 is 25%','percentage == 25.0')],['A percentage is a part divided by a whole, multiplied by 100.','Use late / total before multiplying.'],setup='',
# A similar problem solved in steps, shown instead of this exercise's own solution. Never reuse its names or answer.
workedExample=dict(problem='Out of 80 clinic appointments, 10 were missed. What percentage were missed?',steps=[
 dict(text='Give the two numbers names, so the code says what they mean.',code='appointments = 80\nmissed = 10'),
 dict(text='A percentage starts as a fraction: the part divided by the whole. Here the part is `missed` and the whole is `appointments`.',code='missed / appointments  # 0.125'),
 dict(text='Multiply by 100 to turn the fraction into a percentage. Python works left to right here, dividing first, so no brackets are needed.',code='missed / appointments * 100  # 12.5'),
 dict(text='Keep the result in a variable, so you can print it or use it again.',code='missed_rate = missed / appointments * 100\nprint(missed_rate)  # prints 12.5')],
 expect='12.5\n',close='Now use the same steps for `late` and `total`.'))
predict('v-string','values','Text or number?','Choose the output.','value = "18"\nprint(value + "2")',['20','182','TypeError'],1,'Both operands are strings, so + concatenates them. int(value) + 2 would be arithmetic.',why=['Both values are in quotes, so they’re text, not numbers. What does + do with two pieces of text?', None, 'A TypeError comes from mixing text and a number. Here both sides of + are text.'])
check('v-check-days','values','Weeks into days','weeks already holds a number. Set days to the number of days in that many weeks. Use weeks, not the number 6.','weeks = 6\n# Set days below\n','weeks = 6\ndays = weeks * 7',[('6 weeks is 42 days','days == 42')],'weeks * 7 uses whatever weeks holds, so the same line works for any number of weeks.')
check('v-check-total','values','Fix the total','This code stops with an error. Fix it so total holds the number 20.','waits_text = "18"\ntotal = waits_text + 2\n','waits_text = "18"\ntotal = int(waits_text) + 2',[('total is the number 20','total == 20')],'"18" is a string. int(waits_text) turns it into the number 18, so + 2 adds instead of trying to join. ("Concatenate" means join.)',type='debug')
check('v-check-greeting','values','A greeting','name holds a string. Set message to the text Hello, Priya by joining "Hello, " and name.','name = "Priya"\n# Set message below\n','name = "Priya"\nmessage = "Hello, " + name',[('message is "Hello, Priya"','message == "Hello, Priya"'),('name is unchanged','name == "Priya"')],'+ joins two strings into one. The space after the comma is inside the quote marks.')
stage('decisions','Decisions & boundaries','Foundations','Turn rules into conditions. Get the edge cases right.','Write a rule and explain what happens at its boundary.',
'if runs a block only when its condition is true. elif tests another case; else catches what remains. Boundary choices matter: > 18 excludes exactly 18, while >= 18 includes it. Combine conditions using and, or and not. Decide the rule before writing syntax.',
'weeks = 18\nif weeks > 18:\n    status = "over threshold"\nelse:\n    status = "within threshold"\nprint(status)')
predict('d-edge','decisions','Exactly at the boundary','What does this print?','weeks = 18\nprint(weeks > 18, weeks >= 18)',['True True','False True','False False'],1,'Exactly 18 isn’t more than 18, but it is at least 18.',why=['Is 18 greater than 18? Check the first comparison on its own.', None, '>= also allows the two sides to be equal. Check the second comparison with weeks at exactly 18.'])
code('d-over','decisions','More than 18 weeks','Write over_target(weeks). Return True when weeks is more than 18, and False otherwise. Exactly 18 isn’t over.','def over_target(weeks):\n    pass\n','def over_target(weeks):\n    return weeks > 18',[('Below the boundary','over_target(17) is False'),('At the boundary','over_target(18) is False'),('Above the boundary','over_target(19) is True')],['A comparison already gives True or False, so you can return it straight away.','More than 18 leaves out 18 itself. Which comparison leaves out the edge?'])
code('d-safe','decisions','Nothing to divide by','Write breach_rate(late, total). Return late divided by total. If total is 0, return None instead, because you can’t divide by 0. Both are whole numbers, 0 or more, and late is never more than total.','def breach_rate(late, total):\n    pass\n','def breach_rate(late, total):\n    if total == 0:\n        return None\n    return late / total',[('A non-empty list','breach_rate(25, 100) == 0.25'),('Zero denominator','breach_rate(0, 0) is None'),('No late pathways','breach_rate(0, 10) == 0')],['Check total before you divide.','If total == 0, return None straight away, so the division never runs.'])
code('d-eligibility','decisions','Either one is enough','Write should_review(weeks, urgent). Return True if urgent is True or weeks is more than 18, and False otherwise. urgent is always True or False.','def should_review(weeks, urgent):\n    pass\n','def should_review(weeks, urgent):\n    return urgent or weeks > 18',[('Urgent and short wait','should_review(2, True) is True'),('Non-urgent long wait','should_review(22, False) is True'),('Neither condition','should_review(18, False) is False')],['Either condition on its own is enough.','or gives True when at least one side is True.'])
code('d-debug','decisions','A rule that always says yes','is_valid_status(status) should return True only for "Scheduled" or "Completed", and False for anything else. At the moment it says yes to any text. Fix it.','def is_valid_status(status):\n    return status == "Scheduled" or "Completed"\n','def is_valid_status(status):\n    return status == "Scheduled" or status == "Completed"',[('Scheduled accepted',"is_valid_status('Scheduled') is True"),('Completed accepted',"is_valid_status('Completed') is True"),('Other text rejected',"is_valid_status('Cancelled') is False"),('Empty rejected',"is_valid_status('') is False")],['Python reads the line as two separate questions: status == "Scheduled", or "Completed" on its own.','Text that isn’t empty counts as True, so the second half always passes. Compare status with each word.'],type='debug')
code('d-classify','decisions','Three bands, no gaps','Write wait_band(weeks). Return "short" for 6 weeks or fewer, "medium" for more than 6, up to and including 18, and "long" for more than 18. weeks is never negative.','def wait_band(weeks):\n    pass\n','def wait_band(weeks):\n    if weeks <= 6:\n        return "short"\n    elif weeks <= 18:\n        return "medium"\n    return "long"',[('6 is short',"wait_band(6) == 'short'"),('7 is medium',"wait_band(7) == 'medium'"),('18 is medium',"wait_band(18) == 'medium'"),('19 is long',"wait_band(19) == 'long'")],['Test the bands in order, smallest first. Once one returns, the lines below it don’t run.','After the 6-week test, the next one only needs to ask whether weeks is 18 or fewer.'])
CH2_CHECKS_ADDED='2026-12-17'
check('d-check-battery','decisions','Low battery','Write battery_warning(percent). Return "low" when percent is 20 or less, and "ok" otherwise. percent is a whole number from 0 to 100.','def battery_warning(percent):\n    pass\n','def battery_warning(percent):\n    if percent <= 20:\n        return "low"\n    return "ok"',[('Exactly 20 is low',"battery_warning(20) == 'low'"),('21 is ok',"battery_warning(21) == 'ok'"),('0 is low',"battery_warning(0) == 'low'")],'20 is the edge, and it counts as low: 20% gives "low" and 21% gives "ok".',added=CH2_CHECKS_ADDED)
check('d-check-grade','decisions','Exam grades','Write exam_grade(score). Return "fail" for a score under 40, "pass" for 40 to 69, and "distinction" for 70 or more. score is a whole number from 0 to 100.','def exam_grade(score):\n    pass\n','def exam_grade(score):\n    if score < 40:\n        return "fail"\n    elif score < 70:\n        return "pass"\n    return "distinction"',[('39 is a fail',"exam_grade(39) == 'fail'"),('40 is a pass',"exam_grade(40) == 'pass'"),('69 is a pass',"exam_grade(69) == 'pass'"),('70 is a distinction',"exam_grade(70) == 'distinction'")],'Each edge belongs to the higher band: 40 is a pass and 70 is a distinction. Testing the bands in order, from either end, means each test needs only one edge.',added=CH2_CHECKS_ADDED)
check('d-check-ride','decisions','Tall enough and old enough','can_ride(height, age) should let someone ride only when they’re at least 120 cm tall and at least 8 years old. At the moment it lets in anyone who meets just one of those rules. Fix it.','def can_ride(height, age):\n    return height >= 120 or age >= 8\n','def can_ride(height, age):\n    return height >= 120 and age >= 8',[('Tall enough and old enough','can_ride(130, 10) is True'),('Too short','can_ride(110, 10) is False'),('Too young','can_ride(130, 6) is False'),('Exactly at both limits','can_ride(120, 8) is True')],'Both rules must hold, so they need and. With or, a tall 6-year-old or a short 10-year-old would have got on.',type='debug',added=CH2_CHECKS_ADDED)
stage('loops','Loops & small algorithms','Foundations','Visit values, keep track of a result and stop when you should.','Write and trace a loop over unfamiliar data.',
'A for loop visits each item in an iterable. Accumulators keep a running total or collect selected items. Put initialisation before the loop and return after it. range(stop) excludes stop. A while loop repeats while a condition stays true: something must change or it may never finish.',
'waits = [5, 21, 32]\ncount = 0\nfor weeks in waits:\n    if weeks > 18:\n        count += 1\nprint(count)')
predict('l-trace','loops','Trace the running total','What does this print?','total = 0\nfor value in [3, 8, 2]:\n    if value > 3:\n        total += value\nprint(total)',['13','8','10'],1,'Only 8 is more than 3, so it’s the only value added. total goes from 0 to 8.',why=['That adds every value. The `if` line lets only some through: which values are more than 3?', None, 'Check 2 against `value > 3`. Is 2 more than 3?'])
parsons('l-order','loops','Put the loop together','Put the lines in order to count the waits of more than 18 weeks. The indentation is already done for you.',['waits = [4, 20, 30]','count = 0','for weeks in waits:','    if weeks > 18:','        count += 1','print(count)'],'count starts at 0 once, before the loop. It goes up inside the if, and it’s printed once, after the loop.')
code('l-count','loops','Count the long waits','Write count_over(waits, threshold). Return how many values in waits are more than threshold. A value exactly at threshold doesn’t count. An empty list gives 0.','def count_over(waits, threshold):\n    pass\n','def count_over(waits, threshold):\n    count = 0\n    for value in waits:\n        if value > threshold:\n            count += 1\n    return count',[('Mixed waits','count_over([4, 18, 19, 32], 18) == 2'),('Different threshold','count_over([1, 5, 8], 4) == 2'),('Empty input','count_over([], 18) == 0')],['Start a counter at 0, before the loop. Inside the loop, add 1 only when the value is more than threshold.','Return the counter after the loop, once every value has been checked.'])
code('l-total','loops','A running total','Write total_wait(waits). Return all the values in waits added together. An empty list gives 0.','def total_wait(waits):\n    pass\n','def total_wait(waits):\n    total = 0\n    for weeks in waits:\n        total += weeks\n    return total',[('Several waits','total_wait([3, 7, 11]) == 21'),('Empty input','total_wait([]) == 0'),('One value','total_wait([9]) == 9')],['Start a total at 0, before the loop.','Inside the loop, use += to add each value to the total. Return the total after the loop.'])
code('l-filter','loops','Collect the right values','Write long_waits(waits). Return a new list of the values in waits that are more than 18, in the order they appear. A value of exactly 18 doesn’t count. If none are more than 18, or the list is empty, return an empty list.','def long_waits(waits):\n    pass\n','def long_waits(waits):\n    result = []\n    for weeks in waits:\n        if weeks > 18:\n            result.append(weeks)\n    return result',[('Order preserved','long_waits([30, 4, 19, 18, 30]) == [30, 19, 30]'),('Empty result','long_waits([1, 2]) == []'),('Empty input','long_waits([]) == []')],['Start with an empty list, [], before the loop. Use .append() to add each value that’s more than 18.','Return the new list after the loop. A return inside the loop would stop after the first value.'])
code('l-debug','loops','The return is too early','add_all(values) should return all the values added together, and 0 for an empty list. At the moment it stops too soon. Fix it.','def add_all(values):\n    total = 0\n    for value in values:\n        total += value\n        return total\n','def add_all(values):\n    total = 0\n    for value in values:\n        total += value\n    return total',[('All values included','add_all([2, 4, 9]) == 15'),('Empty input','add_all([]) == 0')],['return hands back a value and ends the function straight away.','How far is return indented? It should run once, after the loop has finished.'],type='debug')
code('l-first','loops','Stop when you find it','Write first_long(waits). Return the first value in waits that’s more than 18. A value of exactly 18 doesn’t count. If there isn’t one, or the list is empty, return None.','def first_long(waits):\n    pass\n','def first_long(waits):\n    for weeks in waits:\n        if weeks > 18:\n            return weeks\n    return None',[('First, not largest','first_long([4, 20, 50]) == 20'),('No match','first_long([4, 18]) is None'),('Empty input','first_long([]) is None')],['As soon as you find a value more than 18, return it. return ends the function, so the loop stops there.','Return None after the loop, once every value has been checked.'])
stage('collections','Lists, dictionaries & sets','Foundations','Choose a structure. Find, update and group records.','Build a summary from a list of records without copying code.',
'A list holds an ordered sequence. A dictionary maps keys to values; get(key, default) handles a missing key. A set holds unique values. Lists and dictionaries are mutable: two names can refer to the same object. Copy deliberately when a change should not affect the original.',
'records = [{"specialty": "ENT", "total": 12},\n           {"specialty": "ENT", "total": 8}]\nsummary = {}\nfor row in records:\n    name = row["specialty"]\n    summary[name] = summary.get(name, 0) + row["total"]\nprint(summary)')
predict('c-alias','collections','Two names, one list','What does original contain after this runs?','original = [4, 8]\ncopy = original\ncopy.append(12)',['[4, 8]','[4, 8, 12]','[12]'],1,'Assignment does not copy a list. Both names reference the same mutable object.',why=['Does copy = original create a second list, or a second name for the same list?', None, 'append adds an item to the end of a list. It doesn’t replace what’s already there.'])
code('c-copy','collections','Keep the original intact','Write add_wait(waits, new_wait). Return a new list containing the original items followed by new_wait. Do not change waits.','def add_wait(waits, new_wait):\n    pass\n','def add_wait(waits, new_wait):\n    return waits + [new_wait]',[('New value appended','add_wait([3, 9], 20) == [3, 9, 20]'),('Input remains unchanged','(lambda x: (add_wait(x, 7), x)[1] == [1, 2])([1, 2])'),('New list returned','(lambda x: add_wait(x, 4) is not x)([])')],['Create a fresh list rather than appending to the input.','waits + [new_wait] constructs a new list.'])
code('c-lookup','collections','A missing specialty','Write get_total(totals, specialty). Look up the specialty in a dictionary; return 0 when the key is missing.','def get_total(totals, specialty):\n    pass\n','def get_total(totals, specialty):\n    return totals.get(specialty, 0)',[('Existing key',"get_total({'ENT': 42}, 'ENT') == 42"),('Missing key',"get_total({'ENT': 42}, 'Cardiology') == 0"),('Empty dictionary',"get_total({}, 'ENT') == 0")],['A direct [] lookup raises KeyError when a key is absent.','Dictionary get accepts a default value.'])
code('c-group','collections','Your first grouped summary','Write specialty_totals(records). Each record has "specialty" and "total" keys. Return a dictionary adding totals for repeated specialties.','def specialty_totals(records):\n    pass\n','def specialty_totals(records):\n    result = {}\n    for row in records:\n        name = row["specialty"]\n        result[name] = result.get(name, 0) + row["total"]\n    return result',[('Repeated specialties',"specialty_totals([{'specialty':'ENT','total':4},{'specialty':'ENT','total':6},{'specialty':'Eyes','total':2}]) == {'ENT':10,'Eyes':2}"),('Empty records','specialty_totals([]) == {}')],['Use specialty as the dictionary key.','Read the previous total with get(name, 0), then add this row.'])
code('c-unique','collections','Which providers appear?','Write unique_providers(records). Each record has a "provider" key. Return a set of provider names.','def unique_providers(records):\n    pass\n','def unique_providers(records):\n    return {row["provider"] for row in records}',[('Duplicates removed',"unique_providers([{'provider':'A'},{'provider':'B'},{'provider':'A'}]) == {'A','B'}"),('Empty set','unique_providers([]) == set()')],['A set automatically removes duplicates.','Start with set() and add each provider, or use a set comprehension.'])
code('c-sort','collections','The top specialties','Write top_names(totals, n). Return the names of the n largest dictionary values. Values are distinct, so ties need not be handled. Leave totals unchanged.','def top_names(totals, n):\n    pass\n','def top_names(totals, n):\n    return sorted(totals, key=totals.get, reverse=True)[:n]',[('Descending order',"top_names({'ENT':4,'Eyes':9,'Heart':6}, 2) == ['Eyes','Heart']"),('n exceeds size',"top_names({'ENT':4}, 5) == ['ENT']"),('Zero requested',"top_names({'ENT':4}, 0) == []")],['sorted() accepts a key function and reverse=True.','Sort dictionary keys using totals.get as the key function, then slice.'])
code('c-filter','collections','Incomplete pathways only','Write incomplete_only(records). Keep records whose "part" value is "Part_2", preserving order. This is a filter over invented records.','def incomplete_only(records):\n    pass\n','def incomplete_only(records):\n    return [row for row in records if row["part"] == "Part_2"]',[('Keep the right part',"incomplete_only([{'part':'Part_1','n':4},{'part':'Part_2','n':8}]) == [{'part':'Part_2','n':8}]"),('Empty input','incomplete_only([]) == []')],['Look at each row dictionary, then compare its part value.','Append the entire matching record, not just its part field.'])
stage('functions','Functions & decomposition','Building blocks','Turn an idea into small, reusable pieces with clear contracts.','Write a function from a specification and test it with new inputs.',
'A function takes parameters, does one job, and returns a result. print displays something; return passes a value to the caller. Values inside a function are usually local. Use small functions to separate parsing, filtering and calculation. A default argument should not be a mutable list or dictionary when you expect a fresh object each call.',
'def mean(values):\n    if not values:\n        return None\n    return sum(values) / len(values)\n\nanswer = mean([5, 10, 15])\nprint(answer)')
predict('f-return','functions','Printed is not returned','What is printed on the final line?','def double(value):\n    print(value * 2)\n\nresult = double(4)\nprint(result)',['8','None','4'],1,'The function prints 8, then implicitly returns None. The final print therefore displays None.',why=['8 is printed inside the function. What value does result hold once the function finishes? Look for a return line.', None, '4 is the argument passed in. result holds what the function returns, not what it was given.'])
code('f-mean','functions','One job, one result','Write mean_wait(waits). Return the arithmetic mean, or None for an empty list.','def mean_wait(waits):\n    pass\n','def mean_wait(waits):\n    if not waits:\n        return None\n    return sum(waits) / len(waits)',[('Mean of several values','mean_wait([4, 8, 12]) == 8'),('Fractional result','mean_wait([1, 2]) == 1.5'),('Empty input','mean_wait([]) is None')],['An average is a total divided by a count.','Check for an empty list before dividing by len(waits).'])
code('f-default','functions','A default that remembers too much','Fix append_note. Every call without an explicit notes list should start a fresh list. Calls with a supplied list should append to that list.','def append_note(note, notes=[]):\n    notes.append(note)\n    return notes\n','def append_note(note, notes=None):\n    if notes is None:\n        notes = []\n    notes.append(note)\n    return notes',[('Fresh default on each call',"append_note('first') == ['first'] and append_note('second') == ['second']"),('Supplied list used',"append_note('b', ['a']) == ['a','b']")],['Default values are created when the function is defined, not on each call.','Use None as the default and create [] inside the function.'],type='debug')
code('f-bands','functions','Rebuild a real project step','Write breach_columns(columns). Keep strings beginning with "Gt " whose second whitespace-separated token is an integer >= 18. Other strings are ignored. All strings beginning "Gt " follow Gt N Weeks. Preserve order.','def breach_columns(columns):\n    pass\n','def breach_columns(columns):\n    result = []\n    for col in columns:\n        if col.startswith("Gt ") and int(col.split()[1]) >= 18:\n            result.append(col)\n    return result',[('A mix of columns',"breach_columns(['Provider','Gt 0 Weeks','Gt 18 Weeks','Gt 52 Weeks']) == ['Gt 18 Weeks','Gt 52 Weeks']"),('No matches',"breach_columns(['Total','Gt 17 Weeks']) == []"),('Keep input order',"breach_columns(['Gt 52 Weeks','Gt 18 Weeks']) == ['Gt 52 Weeks','Gt 18 Weeks']")],['First check the prefix, then parse the number.','Use int(col.split()[1]) only after confirming the prefix.'],project=True)
code('f-compose','functions','A small pipeline','Write summarise(waits). Return a dictionary with keys count, total and mean. For empty input, mean is None.','def summarise(waits):\n    pass\n','def summarise(waits):\n    count = len(waits)\n    total = sum(waits)\n    return {"count": count, "total": total, "mean": total / count if count else None}',[('Normal summary',"summarise([2, 4, 9]) == {'count':3,'total':15,'mean':5}"),('Empty summary',"summarise([]) == {'count':0,'total':0,'mean':None}")],['Work out each field separately before building the dictionary.','Reuse the count and total when calculating the mean.'])
code('f-scope','functions','Use the input, not the global','Fix percentage so it uses both supplied arguments. Do not depend on the global variable.','total = 100\n\ndef percentage(late, count):\n    return late / total * 100\n','def percentage(late, count):\n    return late / count * 100',[('Different denominator','percentage(5, 20) == 25'),('Another input','percentage(3, 12) == 25')],['Which name is a parameter, and which is a global variable?','The denominator should be count. Inputs here are positive.'],type='debug')
# Moved unchanged from Values & text: they need def, which this chapter teaches. IDs and saved progress are unchanged.
code('v-convert','functions','Numbers wearing a disguise','Write add_waits(first, second). Both inputs are whole-number strings. Return their numeric sum, not joined text.','def add_waits(first, second):\n    pass\n','def add_waits(first, second):\n    return int(first) + int(second)',[('Two positive numeric strings',"add_waits('12', '8') == 20"),('Zero and a negative number',"add_waits('0', '-3') == -3")],['What is the type of each input? Convert before adding.','int("12") produces the integer 12.'])
code('v-label','functions','Make the result readable','Write wait_label(name, weeks). Return text in exactly this format: Cardiology: 21 weeks. The name and integer weeks can change.','def wait_label(name, weeks):\n    pass\n','def wait_label(name, weeks):\n    return f"{name}: {weeks} weeks"',[('Cardiology label',"wait_label('Cardiology', 21) == 'Cardiology: 21 weeks'"),('A different specialty',"wait_label('ENT', 8) == 'ENT: 8 weeks'")],['An f-string can insert both inputs into a string.','Keep the colon, spaces and word weeks in the required format.'])
code('v-clean','functions','Untidy specialty names','Write clean_name(text). Remove spaces at both ends and convert the result to lowercase. Keep spaces inside the name.','def clean_name(text):\n    pass\n','def clean_name(text):\n    return text.strip().lower()',[('Spaces and mixed case',"clean_name('  Oral SURGERY  ') == 'oral surgery'"),('Empty text',"clean_name('   ') == ''")],['String methods return a new string.','Try strip() followed by lower().'])
code('v-split','functions','Read a waiting-time band','Write lower_bound(label). Labels follow the format Gt 18 Weeks. Return the integer in the middle. This is a useful building block for parsing labelled data.','def lower_bound(label):\n    pass\n','def lower_bound(label):\n    return int(label.split()[1])',[('18-week band',"lower_bound('Gt 18 Weeks') == 18"),('104-week band',"lower_bound('Gt 104 Weeks') == 104"),('Zero-week band',"lower_bound('Gt 0 Weeks') == 0")],['split() with no argument separates words on whitespace.','Python indexes from zero: the middle word is at index 1.'])
stage('reliability','Errors, tests & debugging','Building blocks','Treat a failing test as information. Check the awkward cases.','Find a bug and write a test that would catch it again.',
'Read the last line of an exception first, then find the relevant line in your code. SyntaxError means Python cannot parse the program; a wrong result may run without an exception. Catch only errors you can handle. Test a typical case, a boundary and an empty or invalid case. Assertions turn expectations into executable checks.',
'def safe_int(text):\n    try:\n        return int(text)\n    except ValueError:\n        return None\n\nassert safe_int("12") == 12\nassert safe_int("missing") is None')
code('r-parse','reliability','Handle one expected error','Write parse_count(text). Return int(text), or None if conversion raises ValueError. Inputs are strings.','def parse_count(text):\n    pass\n','def parse_count(text):\n    try:\n        return int(text)\n    except ValueError:\n        return None',[('Valid number',"parse_count('42') == 42"),('Invalid text',"parse_count('missing') is None"),('Whitespace',"parse_count(' 7 ') == 7")],['Place the risky conversion in a try block.','Catch ValueError specifically.'])
code('r-validate','reliability','Reject an impossible count','Write validate_count(value). Return the value if it is a non-negative integer (bool is not accepted). Otherwise raise ValueError. A helper rejects(callable) is supplied for the tests.','def validate_count(value):\n    pass\n','def validate_count(value):\n    if type(value) is not int or value < 0:\n        raise ValueError("Count must be a non-negative integer")\n    return value',[('Valid zero','validate_count(0) == 0'),('Valid positive','validate_count(4) == 4'),('Negative rejected','rejects(lambda: validate_count(-1))'),('Text and bool rejected',"rejects(lambda: validate_count('4')) and rejects(lambda: validate_count(True))")],['bool is a subclass of int. type(value) is int excludes it.','Raise ValueError when the type or range is wrong.'],setup='def rejects(fn):\n    try:\n        fn()\n    except ValueError:\n        return True\n    return False')
code('r-test','reliability','Write the regression test','Write test_boundary(fn). Use assert statements to check that fn(18) is False and fn(19) is True. The checks will run your test against a correct function and a buggy >= version.','def test_boundary(fn):\n    pass\n','def test_boundary(fn):\n    assert fn(18) is False\n    assert fn(19) is True',[('Correct implementation passes','accepts_test(test_boundary, lambda x: x > 18)'),('Buggy >= implementation fails','not accepts_test(test_boundary, lambda x: x >= 18)'),('Always-false implementation fails','not accepts_test(test_boundary, lambda x: False)')],['Your function receives another function named fn. Call it with boundary inputs.','An assert should fail for a bad result and do nothing for a good result.'],setup='def accepts_test(test, fn):\n    try:\n        test(fn)\n    except AssertionError:\n        return False\n    return True')
code('r-average','reliability','A misleading average','Fix pooled_rate(rows). Each tuple is (late, total). Return sum(late) / sum(total), or None if the overall total is zero. Do not average percentages.','def pooled_rate(rows):\n    rate_sum = 0\n    for late, total in rows:\n        rate_sum += late / total\n    return rate_sum / len(rows)\n','def pooled_rate(rows):\n    total = sum(count for late, count in rows)\n    return sum(late for late, count in rows) / total if total else None',[('Different group sizes','abs(pooled_rate([(9, 10), (10, 100)]) - 19/110) < 1e-10'),('Empty input','pooled_rate([]) is None'),('Zero total','pooled_rate([(0, 0)]) is None')],['Large and small groups must contribute in proportion to their counts.','Add numerators and denominators separately before dividing.'],type='debug',project=True)
predict('r-exception','reliability','Read the exception','Which exception will Python raise?','record = {"total": 12}\nprint(record["late"])',['IndexError','KeyError','ValueError'],1,'late is a missing dictionary key. A missing list position would raise IndexError.',why=['IndexError is for list positions that don’t exist. record is a dictionary, looked up by key.', None, 'ValueError means a value of the right type that can’t be used, such as int("abc"). What is missing here?'])
stage('files','Files, JSON & project structure','Building blocks','Move from isolated snippets to reproducible little programs.','Read a small dataset, validate it and explain how to run your code.',
'JSON represents structured values; CSV represents rows and columns. File reads produce text, so numeric CSV fields usually need conversion. with closes a file even if something goes wrong. Keep reusable functions separate from the code that runs a script, using if __name__ == "__main__". These exercises use an in-browser virtual filesystem, not files on your computer.',
'import csv\nfrom io import StringIO\n\ntext = "specialty,total\\nENT,12\\nEyes,8\\n"\nrows = list(csv.DictReader(StringIO(text)))\nprint(sum(int(row["total"]) for row in rows))')
code('io-json','files','A JSON response','Write read_total(text). Parse the JSON string and return the value of its "total" field. Assume valid JSON containing that key.','import json\n\ndef read_total(text):\n    pass\n','import json\ndef read_total(text):\n    return json.loads(text)["total"]',[('Parse a total',"read_total('{\"total\": 42}') == 42"),('Zero preserved',"read_total('{\"total\": 0, \"provider\": \"A\"}') == 0")],['json.loads turns a JSON string into Python values.','Load the string first, then use dictionary lookup.'])
code('io-csv','files','Your first CSV loader','Write csv_total(text). text is CSV with specialty,total columns. Add the total values and return an int. Header-only input returns 0.','import csv\nfrom io import StringIO\n\ndef csv_total(text):\n    pass\n','import csv\nfrom io import StringIO\ndef csv_total(text):\n    return sum(int(row["total"]) for row in csv.DictReader(StringIO(text)))',[('Several rows',"csv_total('specialty,total\\nENT,12\\nEyes,8\\n') == 20"),('Header only',"csv_total('specialty,total\\n') == 0")],['csv.DictReader returns each row as a dictionary of strings.','Use StringIO(text) as an in-memory text file and convert total to int.'])
code('io-write','files','Write, then read','Write save_message(path, message). Write message to the virtual text file at path using UTF-8. Return None. The tests read the file back.','def save_message(path, message):\n    pass\n','def save_message(path, message):\n    with open(path, "w", encoding="utf-8") as handle:\n        handle.write(message)',[('Exact text saved',"save_message('/tmp/fieldwork.txt', 'Helo, Cymru!') is None and open('/tmp/fieldwork.txt', encoding='utf-8').read() == 'Helo, Cymru!'"),('Existing text replaced',"save_message('/tmp/fieldwork.txt', 'new') is None and open('/tmp/fieldwork.txt', encoding='utf-8').read() == 'new'")],['Use mode "w" to write or replace a text file.','A with statement closes the handle automatically.'])
code('io-roundtrip','files','Keep a reproducible record','Write encode_summary(summary). Return a JSON string. It must round-trip back to the same dictionary and have keys sorted for a stable representation.','import json\n\ndef encode_summary(summary):\n    pass\n','import json\ndef encode_summary(summary):\n    return json.dumps(summary, sort_keys=True)',[('Values survive JSON','json.loads(encode_summary({"total":12,"late":3})) == {"total":12,"late":3}'),('Stable key order',"encode_summary({'z':1,'a':2}).index('a') < encode_summary({'z':1,'a':2}).index('z')")],['json.dumps converts Python values into JSON text.','Its sort_keys argument can make dictionary output stable.'])
predict('io-main','files','Imported or run?','Suppose this file is imported by another Python file. Which line prints?','print("loading")\n\nif __name__ == "__main__":\n    print("running")',['loading only','running only','both'],0,'Top-level code runs on import. The main guard runs only when the file itself is the entry point.',why=[None, 'print("loading") isn’t inside any if, so it runs as soon as the file is imported. Start there.', 'When a file is imported, __name__ is the module’s name, not "__main__". Does the second print run?'])
stage('fluency','Objects & Python fluency','More independent','Understand objects, comprehensions and lazy iteration.','Read unfamiliar Python and choose a simple implementation.',
'An object combines data with behaviour. self refers to the instance whose method is running. A list comprehension builds a list now; a generator yields values on demand. Prefer clear code over clever code. Type hints describe an intended contract, but Python does not automatically enforce them.',
'class Counter:\n    def __init__(self):\n        self.value = 0\n\n    def add(self, amount):\n        self.value += amount\n\nfirst = Counter()\nfirst.add(3)\nprint(first.value)')
code('o-class','fluency','An independent little counter','Create a WaitCounter class. A new instance has total = 0. Its add(amount) method adds amount to that instance total. Different instances must have independent totals.','class WaitCounter:\n    # Add __init__ and add methods\n    pass\n','class WaitCounter:\n    def __init__(self):\n        self.total = 0\n    def add(self, amount):\n        self.total += amount',[('New instance starts at zero','WaitCounter().total == 0'),('Adds values','counter_check(WaitCounter)'),('Instances independent','independent_check(WaitCounter)')],['Initialise self.total inside __init__.','Methods take self as the first parameter. Update self.total in add.'],setup='def counter_check(cls):\n    c=cls()\n    c.add(3)\n    c.add(4)\n    return c.total == 7\ndef independent_check(cls):\n    a,b=cls(),cls()\n    a.add(8)\n    return b.total == 0')
code('o-comp','fluency','A readable comprehension','Write doubled_long(waits). Return a list containing twice each value strictly above 18. Preserve order. Try one comprehension.','def doubled_long(waits):\n    pass\n','def doubled_long(waits):\n    return [weeks * 2 for weeks in waits if weeks > 18]',[('Filter then transform','doubled_long([4, 20, 18, 30]) == [40, 60]'),('Empty input','doubled_long([]) == []')],['A comprehension has expression, for clause and optional if clause.','Filter with if weeks > 18; the output expression is weeks * 2.'])
code('o-generator','fluency','One value at a time','Write long_wait_generator(waits). Use yield to produce only waits strictly above 18. Return a generator, not a list.','def long_wait_generator(waits):\n    pass\n','def long_wait_generator(waits):\n    for weeks in waits:\n        if weeks > 18:\n            yield weeks',[('Right values','list(long_wait_generator([5, 22, 18, 31])) == [22,31]'),('Generator type',"type(long_wait_generator([])).__name__ == 'generator'"),('Empty input','list(long_wait_generator([])) == []')],['yield pauses a function and produces one item.','Use a loop with a condition, and yield each matching value.'])
predict('o-hint','fluency','Hints are not runtime checks','What does this print?','def echo(value: int) -> int:\n    return value\n\nprint(echo("hello"))',['TypeError','hello','int'],1,'Python annotations do not enforce types by themselves. A type checker can report this mismatch before runtime.',why=['Type hints describe what you intend. Does Python check them when the function runs?', None, 'The function returns value unchanged. What value was passed in?'])
code('o-zip','fluency','Pair predictions with truth','Write mismatches(actual, predicted). Both lists have equal length. Return the number of positions where the values differ.','def mismatches(actual, predicted):\n    pass\n','def mismatches(actual, predicted):\n    return sum(a != p for a, p in zip(actual, predicted))',[('Some errors','mismatches([1,0,1,0], [1,1,0,0]) == 2'),('No values','mismatches([], []) == 0'),('All correct','mismatches([1,0], [1,0]) == 0')],['zip lets you visit aligned pairs of values.','True contributes 1 when summed; False contributes 0.'])
stage('data','Data detective with pandas','Data & AI','Filter, group and check denominators on small, inspectable data.','Build a grouped summary on a fresh invented dataset.',
'A DataFrame is a table. A boolean mask selects rows; groupby(...)[...].sum() aggregates groups. axis=1 works across columns in a row. Check missing values and aggregation rows before trusting a chart. Every dataset here is synthetic: it teaches code without making claims about actual healthcare performance.',
'import pandas as pd\n\ndf = pd.DataFrame({"specialty": ["ENT", "ENT", "Eyes"],\n                   "total": [12, 8, 5]})\nsummary = df.groupby("specialty")["total"].sum()\nprint(summary.to_dict())')
code('pd-filter','data','A DataFrame, a clear filter','Write filter_incomplete(df). Return rows where "RTT Part Type" equals "Part_2". Keep all columns and do not modify df.','import pandas as pd\n\ndef filter_incomplete(df):\n    pass\n','def filter_incomplete(df):\n    return df[df["RTT Part Type"] == "Part_2"]',[('Correct rows',"filter_incomplete(pd.DataFrame({'RTT Part Type':['Part_1','Part_2','Part_2'],'total':[10,20,30]}))['total'].tolist() == [20,30]"),('Empty table',"filter_incomplete(pd.DataFrame({'RTT Part Type':pd.Series([],dtype=str),'total':pd.Series([],dtype=int)})).empty")],['A comparison on a column produces a boolean mask.','Use df[mask] to keep matching rows.'],packages=['pandas'],project=True)
code('pd-group','data','Group without double counting','Write grouped_totals(df). Columns are "specialty" and "total". Exclude rows whose specialty is "Total", sum remaining totals by specialty, and return a dictionary.','import pandas as pd\n\ndef grouped_totals(df):\n    pass\n','def grouped_totals(df):\n    rows = df[df["specialty"] != "Total"]\n    return rows.groupby("specialty")["total"].sum().to_dict()',[('Exclude the aggregate',"grouped_totals(pd.DataFrame({'specialty':['ENT','ENT','Eyes','Total'],'total':[4,6,3,13]})) == {'ENT':10,'Eyes':3}"),('One specialty',"grouped_totals(pd.DataFrame({'specialty':['Eyes'],'total':[7]})) == {'Eyes':7}")],['Filter out the aggregate row before grouping.','groupby("specialty")["total"].sum() creates one total per specialty.'],packages=['pandas'],project=True)
code('pd-axis','data','Rows or columns?','Fix row_totals(df). It must add the columns "band_a" and "band_b" for EACH row and return a list.','import pandas as pd\n\ndef row_totals(df):\n    return df[["band_a", "band_b"]].sum(axis=0).tolist()\n','def row_totals(df):\n    return df[["band_a", "band_b"]].sum(axis=1).tolist()',[('Three row totals',"row_totals(pd.DataFrame({'band_a':[1,4,7],'band_b':[2,5,8]})) == [3,9,15]"),('One row',"row_totals(pd.DataFrame({'band_a':[2],'band_b':[8]})) == [10]")],['axis=0 sums down rows to produce column totals.','axis=1 sums across columns for each row.'],type='debug',packages=['pandas'])
code('pd-missing','data','Missing is not zero','Write missing_total_count(df). Return how many entries in the "total" column are missing (None or NaN).','import pandas as pd\n\ndef missing_total_count(df):\n    pass\n','def missing_total_count(df):\n    return int(df["total"].isna().sum())',[('Missing and zero distinguished',"missing_total_count(pd.DataFrame({'total':[0,None,4,float('nan')]})) == 2"),('No missing data',"missing_total_count(pd.DataFrame({'total':[1,2]})) == 0")],['A zero count is a value; a missing count is unknown.','isna() creates a mask that you can sum.'],packages=['pandas'])
code('pd-rate','data','A defensible grouped rate','Write specialty_rates(df). Columns: specialty, late, total. Sum late and total per specialty, divide the sums, return a dictionary. A group with total zero maps to None. No aggregate rows occur in this toy table.','import pandas as pd\n\ndef specialty_rates(df):\n    pass\n','def specialty_rates(df):\n    grouped = df.groupby("specialty")[["late","total"]].sum()\n    return {name: (row["late"] / row["total"] if row["total"] else None) for name, row in grouped.iterrows()}',[('Weighted by actual counts',"abs(specialty_rates(pd.DataFrame({'specialty':['ENT','ENT'],'late':[9,10],'total':[10,100]}))['ENT'] - 19/110) < 1e-10"),('Zero handled',"specialty_rates(pd.DataFrame({'specialty':['Eyes'],'late':[0],'total':[0]})) == {'Eyes':None}")],['Group the numerator and denominator separately, then divide.','You can iterate over the grouped rows to handle zero totals explicitly.'],packages=['pandas'],project=True)
stage('models','Think in models','Data & AI','Measure predictions honestly before reaching for bigger models.','Explain a baseline, held-out data and an appropriate metric.',
'A model needs a baseline and an honest evaluation. Keep training data separate from evaluation data, and learn preprocessing only on training data. Accuracy can mislead when one class is rare. Precision asks how many positive predictions were right; recall asks how many actual positives were found. These toy metrics are coding exercises, not clinical tools.',
'actual = [1, 0, 1, 1]\npredicted = [1, 0, 0, 1]\ncorrect = sum(a == p for a, p in zip(actual, predicted))\nprint(correct / len(actual))')
code('ml-accuracy','models','Measure simple accuracy','Write accuracy(actual, predicted). The lists have equal length. Return the fraction of equal pairs, or None for empty lists.','def accuracy(actual, predicted):\n    pass\n','def accuracy(actual, predicted):\n    if not actual:\n        return None\n    return sum(a == p for a,p in zip(actual,predicted)) / len(actual)',[('Three out of four','accuracy([1,0,1,1], [1,0,0,1]) == 0.75'),('Empty evaluation','accuracy([], []) is None'),('All wrong','accuracy([1,1], [0,0]) == 0')],['Count matching pairs, then divide by the number of examples.','Guard against an empty evaluation set.'])
code('ml-baseline','models','Beat a boring baseline','Write majority_accuracy(labels). For a non-empty binary list, return the accuracy achieved by always predicting its most common label. Empty input returns None.','def majority_accuracy(labels):\n    pass\n','def majority_accuracy(labels):\n    if not labels:\n        return None\n    return max(labels.count(0), labels.count(1)) / len(labels)',[('Imbalanced example','majority_accuracy([0,0,0,1]) == 0.75'),('Tied labels','majority_accuracy([0,1]) == 0.5'),('Empty input','majority_accuracy([]) is None')],['Count zeros and ones. The larger count is how many a constant predictor gets right.','Divide the larger count by len(labels).'])
predict('ml-leak','models','Spot the leak','You will assess performance on unseen data. Which order protects the test set?','Choose a workflow.',['Scale all data → split → train → test','Split → fit scaler on training data → transform both → train → test','Train and test on all data'],1,'Fit preprocessing on training data only. Information from the test set must not influence fitted preprocessing or training.',why=['If the scaler sees all the data first, the test set has influenced training. Which step should come before scaling?', None, 'Testing on the data the model trained on says little about new data. Some data needs to be kept back.'])
code('ml-precision','models','When positive predictions matter','Write precision(actual, predicted). Binary lists have equal length. Return true positives / predicted positives. If there are no predicted positives, return None.','def precision(actual, predicted):\n    pass\n','def precision(actual, predicted):\n    positives = sum(p == 1 for p in predicted)\n    if positives == 0:\n        return None\n    return sum(a == 1 and p == 1 for a,p in zip(actual,predicted)) / positives',[('One correct of two positives','precision([1,0,1], [1,1,0]) == 0.5'),('No predicted positives','precision([1,0], [0,0]) is None'),('Perfect precision','precision([1,1,0], [1,1,0]) == 1')],['The denominator counts predictions equal to 1.','The numerator counts pairs where actual and predicted are both 1.'])
code('ml-recall','models','What did the model miss?','Write recall(actual, predicted). Return true positives / actual positives. If there are no actual positives, return None.','def recall(actual, predicted):\n    pass\n','def recall(actual, predicted):\n    positives = sum(a == 1 for a in actual)\n    if positives == 0:\n        return None\n    return sum(a == 1 and p == 1 for a,p in zip(actual,predicted)) / positives',[('One found of two positives','recall([1,0,1], [1,1,0]) == 0.5'),('Missed positives','recall([1,1,1], [1,0,0]) == 1/3'),('No actual positives','recall([0,0], [1,0]) is None')],['Unlike precision, recall divides by the number of actual positives.','Keep the same true-positive numerator but change the denominator.'])
stage('ai','AI builder foundations','Data & AI','Validate outputs, evaluate systematically and keep engineering in view.','Write small evaluation and validation functions; choose a next AI route.',
'Calling an AI model is only one part of building an AI system. You also need explicit data contracts, held-out evaluation examples, error handling and cost awareness. Test deterministic helpers locally before involving an API. These exercises use supplied data, with no model calls, API keys or paid services. A full ML engineering path also needs mathematics, model training, deployment and operations beyond this starter track.',
'def valid_prediction(value):\n    return (isinstance(value, dict)\n            and value.get("label") in {"yes", "no"}\n            and type(value.get("confidence")) in (int, float)\n            and 0 <= value["confidence"] <= 1)\n\nprint(valid_prediction({"label": "yes", "confidence": 0.8}))')
code('ai-validate','ai','Do not trust the shape','Write valid_prediction(value). Return a bool. Valid values are dictionaries with label equal to "yes" or "no" and confidence an int or float (not bool) between 0 and 1 inclusive. Extra keys are allowed. Any other input returns False.','def valid_prediction(value):\n    pass\n','def valid_prediction(value):\n    if not isinstance(value, dict):\n        return False\n    return value.get("label") in ("yes", "no") and type(value.get("confidence")) in (int, float) and 0 <= value["confidence"] <= 1',[('Valid result',"valid_prediction({'label':'yes','confidence':0.8}) is True"),('Missing field',"valid_prediction({'label':'yes'}) is False"),('Wrong shape','valid_prediction(None) is False'),('Bool excluded',"valid_prediction({'label':'no','confidence':True}) is False"),('Outside range',"valid_prediction({'label':'no','confidence':1.2}) is False")],['Validate the outer type before reading fields. Short-circuit and can protect later checks.','Use type(confidence) in (int, float) to exclude bool.'])
code('ai-evaluate','ai','A tiny evaluation report','Write evaluate(actual, predicted). Equal-length lists contain strings. Return a dictionary with correct, total and accuracy. Empty input gives accuracy None.','def evaluate(actual, predicted):\n    pass\n','def evaluate(actual, predicted):\n    total = len(actual)\n    correct = sum(a == p for a,p in zip(actual,predicted))\n    return {"correct":correct,"total":total,"accuracy":correct/total if total else None}',[('Evaluation summary',"evaluate(['yes','no','yes'], ['yes','yes','yes']) == {'correct':2,'total':3,'accuracy':2/3}"),('Empty report',"evaluate([], []) == {'correct':0,'total':0,'accuracy':None}")],['Reuse what you know about zip, booleans and dictionaries.','Count first, then construct a report with a zero guard.'])
code('ai-normalise','ai','A small text normaliser','Write normalise_label(text). Remove surrounding whitespace and lowercase text. Return "yes" or "no" if it matches either, otherwise None.','def normalise_label(text):\n    pass\n','def normalise_label(text):\n    value = text.strip().lower()\n    return value if value in ("yes","no") else None',[('Case and spaces',"normalise_label(' YES ') == 'yes'"),('No label',"normalise_label('No') == 'no'"),('Unknown label',"normalise_label('maybe') is None")],['Separate normalising from validating.','Clean the text, then check membership in the two allowed labels.'])
code('ai-cost','ai','Understand the units','Write token_cost(input_tokens, output_tokens, input_per_million, output_per_million). Return the total cost using the supplied hypothetical prices. No real provider pricing is implied.','def token_cost(input_tokens, output_tokens, input_per_million, output_per_million):\n    pass\n','def token_cost(input_tokens, output_tokens, input_per_million, output_per_million):\n    return (input_tokens * input_per_million + output_tokens * output_per_million) / 1_000_000',[('Hypothetical prices','abs(token_cost(1000, 500, 2, 8) - 0.006) < 1e-10'),('Zero tokens','token_cost(0, 0, 3, 9) == 0')],['Per-million rates need token counts divided by 1,000,000.','Calculate the input and output components, then add them.'])
predict('ai-holdout','ai','The evaluation set you already tuned on','You edited prompts until every example in your test set passed. What should you do before claiming generalisation?','Choose the strongest next step.',['Report 100% accuracy as proof','Evaluate once on a separate held-out set with relevant cases','Generate more training explanations for the same examples'],1,'A set repeatedly used for changes is a development set. Use genuinely held-out data to estimate generalisation, and report limitations.',why=['Every example passed because you changed the prompts until they did. Would the same score hold on examples you haven’t seen?', None, 'More work on the same examples still only tells you about those examples. How would you find out about new cases?'])
# Additional fundamentals: iteration boundaries, slicing and simple contracts.
code('v-format','functions','Give decimals a consistent shape','Write rate_label(rate). rate is a fraction from 0 to 1. Return a percentage string with exactly one decimal place, such as 25.0%.','def rate_label(rate):\n    pass\n','def rate_label(rate):\n    return f"{rate:.1%}"',[('Quarter formatted',"rate_label(0.25) == '25.0%'"),('Zero formatted',"rate_label(0) == '0.0%'"),('Rounding',"rate_label(1/3) == '33.3%'")],['An f-string format can convert a fraction to a percentage.','The format specifier .1% means one decimal place in percent format.'])
predict('d-truth','decisions','A count of zero','Which line prints?','late = 0\nif late:\n    print("Some patients waited too long")\nelse:\n    print("Nobody waited too long")',['Some patients waited too long','Nobody waited too long','TypeError'],1,'0 counts as False in an if, even though it’s a real number, so the else line runs.',why=['`late` is 0. What does an if do with 0?', None, 'Python can use a number directly as a condition, without comparing it to anything. No error happens here.'])
code('l-range','loops','Don’t lose the last number','Write sum_to(n). Return the whole numbers from 1 to n added together, including n. n is a whole number, 0 or more, and sum_to(0) is 0.','def sum_to(n):\n    pass\n','def sum_to(n):\n    total = 0\n    for value in range(1, n + 1):\n        total += value\n    return total',[('Through five','sum_to(5) == 15'),('Through one','sum_to(1) == 1'),('No positive integers','sum_to(0) == 0')],['range leaves out its stop number: range(1, 5) gives 1, 2, 3 and 4.','To include n, stop one after it.'])
code('l-enumerate','loops','Where are the long waits?','Write long_positions(waits). Return a list of the positions in waits where the value is more than 18. Positions count from 0. A value of exactly 18 doesn’t count. If the list is empty, return an empty list.','def long_positions(waits):\n    pass\n','def long_positions(waits):\n    positions = []\n    for index, weeks in enumerate(waits):\n        if weeks > 18:\n            positions.append(index)\n    return positions',[('Positions, not values','long_positions([4, 21, 18, 30]) == [1,3]'),('First position','long_positions([20]) == [0]'),('Empty input','long_positions([]) == []')],['enumerate(waits) gives each value together with its position. Put two names after for to catch both.','Add the position, not the value, to a new list.'])
code('l-while','loops','A loop that needs to move','countdown(n) should return a list counting down from n to 1: countdown(3) gives [3, 2, 1]. n is a whole number, 0 or more, and countdown(0) gives []. At the moment its loop never ends. Fix it.','def countdown(n):\n    result = []\n    while n > 0:\n        result.append(n)\n    return result\n','def countdown(n):\n    result = []\n    while n > 0:\n        result.append(n)\n        n -= 1\n    return result',[('Counts down','countdown(3) == [3,2,1]'),('Zero input','countdown(0) == []'),('One step','countdown(1) == [1]')],['A while loop stops only when its condition becomes False. What would make n > 0 False?','Inside the loop, after the append, take 1 away from n.'],type='debug')
code('l-skip','loops','Skip the missing values','Write known_total(values). Each value is a whole number, 0 or more, or None for a missing value. Return the numbers added together, leaving out the missing ones. If every value is missing, or the list is empty, return 0. Try continue to skip them.','def known_total(values):\n    pass\n','def known_total(values):\n    total = 0\n    for value in values:\n        if value is None:\n            continue\n        total += value\n    return total',[('Missing and zero','known_total([3,None,0,8]) == 11'),('All missing','known_total([None,None]) == 0'),('Empty input','known_total([]) == 0')],['Check whether the value is None before you add it.','continue skips the rest of the loop’s lines for this value and moves on to the next one.'])
CH3_CHECKS_ADDED='2026-12-18'
check('l-check-below','loops','Dry soil','A plant sensor records soil moisture readings. Write count_below(readings, limit). Return how many readings are below limit. A reading exactly at limit isn’t below it. An empty list gives 0.','def count_below(readings, limit):\n    pass\n','def count_below(readings, limit):\n    below = 0\n    for moisture in readings:\n        if moisture < limit:\n            below += 1\n    return below',[('Two readings below 20','count_below([30, 12, 25, 8], 20) == 2'),('Exactly at the limit isn’t below','count_below([20, 19], 20) == 1'),('Empty list','count_below([], 20) == 0')],'The counter starts at 0 and goes up by 1 for each reading below limit. A reading of exactly limit isn’t less than limit, so it isn’t counted.',added=CH3_CHECKS_ADDED)
check('l-check-passing','loops','Passing scores','Write passing_scores(scores, pass_mark). Return a new list of the scores that are pass_mark or more, in the order they appear. If no score reaches pass_mark, return an empty list.','def passing_scores(scores, pass_mark):\n    pass\n','def passing_scores(scores, pass_mark):\n    passed = []\n    for score in scores:\n        if score >= pass_mark:\n            passed.append(score)\n    return passed',[('Order kept','passing_scores([55, 30, 70, 40], 40) == [55, 70, 40]'),('Exactly the pass mark passes','passing_scores([39, 40], 40) == [40]'),('Nobody passes','passing_scores([10, 20], 40) == []')],'Each score of pass_mark or more is added to the end of the new list, so the order stays the same. A score of exactly pass_mark passes too.',added=CH3_CHECKS_ADDED)
check('l-check-pages','loops','The missing last page','page_numbers(first, last) should return a list of every page number from first to last, including both. first is never more than last, and if they’re the same, the list has just that page. At the moment it leaves out the last page. Fix it.','def page_numbers(first, last):\n    pages = []\n    for page in range(first, last):\n        pages.append(page)\n    return pages\n','def page_numbers(first, last):\n    pages = []\n    for page in range(first, last + 1):\n        pages.append(page)\n    return pages',[('Pages 3 to 6','page_numbers(3, 6) == [3, 4, 5, 6]'),('A single page','page_numbers(7, 7) == [7]'),('Starts at first','page_numbers(1, 2) == [1, 2]')],'range leaves out its stop number, so range(first, last) stopped one page early, before last.',type='debug',added=CH3_CHECKS_ADDED)
code('c-slice','collections','The latest few values','Write latest(values, n). Return a new list containing the last n items in their original order. n is non-negative. For n = 0 return [], and if n exceeds the list size return all items.','def latest(values, n):\n    pass\n','def latest(values, n):\n    return values[-n:] if n else []',[('Last two','latest([1,2,3,4], 2) == [3,4]'),('Zero requested','latest([1,2,3], 0) == []'),('More than available','latest([1,2], 8) == [1,2]'),('Empty input','latest([], 2) == []')],['A negative slice start counts from the end.','Watch out for -0: values[-0:] is the whole list, not an empty one.'])
code('c-tuple','collections','Unpack one record','Write describe_record(record). record is a two-item tuple (name, count). Unpack it and return a string such as ENT has 12 pathways.','def describe_record(record):\n    pass\n','def describe_record(record):\n    name, count = record\n    return f"{name} has {count} pathways"',[('Named tuple values',"describe_record(('ENT',12)) == 'ENT has 12 pathways'"),('Zero count',"describe_record(('Eyes',0)) == 'Eyes has 0 pathways'")],['Assign two variable names from the two-item sequence.','name, count = record unpacks the tuple.'])
code('c-frequency','collections','Count each status','Write status_counts(statuses). Return a dictionary mapping each string to its number of occurrences.','def status_counts(statuses):\n    pass\n','def status_counts(statuses):\n    counts = {}\n    for status in statuses:\n        counts[status] = counts.get(status, 0) + 1\n    return counts',[('Repeated status',"status_counts(['Scheduled','Completed','Scheduled']) == {'Scheduled':2,'Completed':1}"),('Empty input','status_counts([]) == {}')],['Each string is a key; its value is a running count.','Use get(status, 0) to read the previous count.'])
code('f-optional','functions','A useful optional argument','Write above(waits, threshold=18). Return values strictly greater than threshold. It must work with the default, a positional threshold and a keyword threshold.','def above(waits, threshold=18):\n    pass\n','def above(waits, threshold=18):\n    return [w for w in waits if w > threshold]',[('Default threshold','above([4,18,22]) == [22]'),('Positional threshold','above([4,18,22], 10) == [18,22]'),('Keyword threshold','above([4,18,22], threshold=20) == [22]')],['The default is used only if the caller omits that argument.','Use the parameter threshold inside the function; do not hard-code 18.'])
predict('r-specific','reliability','Catch the right thing','What happens?','try:\n    result = 8 / 0\nexcept ValueError:\n    result = None\nprint(result)',['Prints None','Prints 0','Raises ZeroDivisionError'],2,'This operation raises ZeroDivisionError. except ValueError does not catch it. Catch the specific error you intend to handle, or guard the denominator.',why=['result = None only runs if the except catches the error. Which error does 8 / 0 raise, and is that the one named?', 'Dividing by zero doesn’t give 0 in Python. It raises an error: which one, and does except ValueError catch it?', None])
code('io-lines','files','Read a small text file','Write nonempty_lines(path). Read the UTF-8 text file and return a list of stripped lines, excluding lines that become empty. The file lives in the browser virtual filesystem.','def nonempty_lines(path):\n    pass\n','def nonempty_lines(path):\n    with open(path, encoding="utf-8") as handle:\n        return [line.strip() for line in handle if line.strip()]',[('Strip and skip blanks',"nonempty_lines('/tmp/fieldwork_lines.txt') == ['ENT','Eyes']"),('Empty file',"nonempty_lines('/tmp/fieldwork_empty.txt') == []")],['A file handle can be iterated one line at a time.','Strip each line and keep it only when the stripped value is not empty.'],setup='with open("/tmp/fieldwork_lines.txt", "w", encoding="utf-8") as f:\n    f.write(" ENT \\n\\n Eyes\\n")\nwith open("/tmp/fieldwork_empty.txt", "w", encoding="utf-8") as f:\n    f.write("")')

# Authored success explanations: describe the idea each coding task checks.
explanations = {
  "v-rate": "Dividing late by total gives the fraction that is late. Multiplying by 100 expresses it as a percentage: 60 / 240 × 100 is 25, without rounding.",
  "v-convert": "The inputs are strings, so + would join their text. Converting each to an integer makes + add their numeric values.",
  "v-label": "An f-string inserts the supplied name and week count into the requested text. The punctuation and spaces are part of the returned string.",
  "v-clean": "strip removes surrounding whitespace and lower changes letter case. Neither operation removes spaces inside the name.",
  "v-split": "Splitting on whitespace separates the label into words. The second item holds the lower-bound number as text; int converts it for arithmetic.",
  "d-over": "> leaves out 18 itself, so 18 isn’t over. The function hands back the comparison’s answer, True or False.",
  "d-safe": "Checking total first means the division never runs when there’s nothing to divide by. None says there’s no rate, which is different from a rate of 0.",
  "d-eligibility": "or is True when at least one side is True, so an urgent case or a wait over 18 weeks is enough on its own.",
  "d-debug": "Each word needs its own comparison with status. On its own, \"Completed\" is text that isn’t empty, so it always counted as True.",
  "d-classify": "The first band that matches returns, so the lines below it don’t run. Once weeks up to 6 have returned, the next test only needs the top edge, 18.",
  "l-count": "The counter goes up only for values more than threshold. It starts at 0, so an empty list gives 0.",
  "l-total": "The total starts at 0 before the loop, and each value is added once. With an empty list the loop doesn’t run, so the total stays at 0.",
  "l-filter": "Each value more than 18 is added to the end of the new list. The loop visits the values in order, so they stay in order.",
  "l-debug": "Inside the loop, return ended the function after the first value, and an empty list gave None. Lined up with for, return runs once, after every value has been added.",
  "l-first": "return inside the if stops at the first value more than 18. The return None after the loop runs only when nothing matched.",
  "c-copy": "Combining the input list with a new one-item list creates a new list. The caller's original list is left unchanged.",
  "c-lookup": "Dictionary get returns the stored total when the key exists and the supplied default when it does not. A missing specialty therefore gives zero without a KeyError.",
  "c-group": "Each specialty is a dictionary key with a running total. Repeated specialties add to the same key instead of overwriting earlier counts.",
  "c-unique": "A set keeps each provider only once. Repeated records therefore do not create repeated provider names in the result.",
  "c-sort": "Sorting the names by their associated totals, in descending order, puts the largest totals first. Slicing then limits the returned names to n.",
  "c-filter": "The condition tests the part field for each record. Keeping only Part_2 records excludes other pathway parts without changing the retained records.",
  "f-mean": "The mean is the sum divided by the number of waits. An empty input has no mean here, so None avoids division by zero.",
  "f-default": "Default arguments are created once when a function is defined. Using None and creating a list inside the function gives each omitted-list call its own list, while retaining an explicitly supplied list.",
  "f-bands": "Checking the Gt prefix before reading the numeric band separates the relevant columns from other names. Comparing the parsed number includes bands beginning at 18 or above.",
  "f-compose": "Count and total are computed from the same input, then used to build the summary. Guarding the mean when count is zero represents an undefined mean with None.",
  "f-scope": "The calculation uses the supplied count parameter. Reading a global total instead would make the answer depend on unrelated state outside the function.",
  "r-parse": "int converts valid integer text and raises ValueError for invalid integer text. Catching that specific error produces None for the expected failure case.",
  "r-validate": "The contract allows only non-negative integers. Checking the exact type excludes Boolean values, which Python otherwise treats as a kind of integer.",
  "r-test": "Testing both 18 and 19 checks the threshold boundary. These assertions distinguish a strict greater-than rule from one that incorrectly includes 18.",
  "r-average": "A pooled rate divides the combined late count by the combined total. Averaging row rates directly would give small and large groups equal weight; a zero combined total has no defined rate.",
  "io-json": "JSON parsing converts the text into Python values. The total is then read by its dictionary key rather than by a position in the original text.",
  "io-csv": "DictReader uses the header names to identify each field. CSV values are text, so the total field must be converted before the values are summed.",
  "io-write": "Opening with w writes the requested file, replacing existing content. The with block closes the handle, and UTF-8 makes the text encoding explicit.",
  "io-roundtrip": "JSON serialisation produces text that can be decoded again. Sorting dictionary keys makes the output order reproducible across dictionaries with different insertion orders.",
  "o-class": "Assigning total on self inside __init__ gives each counter its own state. Adding to one instance does not change another instance's total.",
  "o-comp": "The condition selects waits above 18, and the expression doubles each selected value. The result is a new list in the input's order.",
  "o-generator": "yield supplies a matching value when the generator is advanced. It can produce long waits one at a time rather than building the entire result list first.",
  "o-zip": "zip pairs corresponding actual and predicted values. Each unequal pair contributes one to the mismatch count.",
  "pd-filter": "The column comparison builds a Boolean mask. Indexing the DataFrame with that mask keeps only the rows whose pathway part is Part_2.",
  "pd-group": "Removing the precomputed Total row avoids counting the summary as another specialty. Grouping and summing then combines the remaining records for each specialty.",
  "pd-axis": "Selecting the two band columns limits what is added. Summing with axis=1 adds across those columns for each row rather than down the rows.",
  "pd-missing": "isna identifies missing entries without treating zero as missing. Summing the Boolean mask counts those missing total values.",
  "pd-rate": "Late counts and totals are summed within each specialty before division. This weights the rate by the actual totals; a specialty with a zero total receives None.",
  "ml-accuracy": "Accuracy counts matching actual and predicted labels and divides by the number of examples. With no examples, the exercise returns None rather than claiming a measured accuracy.",
  "ml-baseline": "Always predicting the most common binary label gets its count correct. Dividing that count by the number of labels gives the majority baseline's accuracy; empty input gives None.",
  "ml-precision": "Precision divides true positives by all positive predictions. If there are no positive predictions, the denominator is zero and the exercise returns None.",
  "ml-recall": "Recall divides true positives by all actual positives. It measures how many actual positives were found; if there are none, this exercise returns None.",
  "ai-validate": "The dictionary check makes field access safe. The label, numeric type and range checks enforce the contract, with an exact numeric type check excluding Boolean confidence values.",
  "ai-evaluate": "Pairwise matches give the correct count, and the input length gives the total. Accuracy is their ratio when examples exist, and None for an empty evaluation.",
  "ai-normalise": "Trimming whitespace and lowercasing make the accepted labels consistent. Membership validation then returns only yes or no, with None for any other label.",
  "ai-cost": "Each token count is multiplied by its own hypothetical per-million rate. Dividing their sum by one million converts the price units to a total cost.",
  "v-format": "The .1% format converts a fraction to percentage text and displays one decimal place. This controls the returned string's representation, including its percent sign.",
  "l-range": "range leaves out its stop number, so stopping at n + 1 includes n. For n = 0, range(1, 1) is empty, so the total stays at 0.",
  "l-enumerate": "enumerate gives each position alongside its value. Adding the position, not the value, to the list gives where the long waits are.",
  "l-while": "Taking 1 from n each time round means n > 0 eventually becomes False, so the loop ends. Appending first keeps n itself in the list.",
  "l-skip": "Checking for None first means a missing value is never added. continue skips only that value, so a real 0 is still added like any other number.",
  "c-slice": "A negative slice start counts back from the end and keeps the original order. Zero needs a separate case because -0 is 0, which would otherwise select the whole list.",
  "c-tuple": "Unpacking gives each of the tuple's two values a name. The returned f-string uses those values in the requested sentence.",
  "c-frequency": "Each status is a dictionary key whose count increases on every occurrence. A default of zero handles the first occurrence without a separate initialisation branch.",
  "f-optional": "The default threshold is used only when the caller omits it. Comparing against the parameter allows both positional and keyword overrides to change the filter.",
  "io-lines": "Iterating the file reads its lines, and strip removes surrounding whitespace. Keeping only non-empty stripped lines excludes blank lines; the with block closes the file."
}

# Worked examples: a similar problem for each Practise exercise, never its own answer.
# Rules and data shapes: the fieldwork-lesson skill. Checked by tests/worked_examples.py.
# Check exercises have none, by design. (v-rate's is with its exercise above.)
WORKED={
 'v-trace':dict(problem='A cupboard holds 30 boxes of gloves, and 8 are used. What does this print?',
  source='stock = 30\nbefore = stock\nstock = stock - 8\nprint(before, stock)',
  steps=[
   dict(line=1,text='`stock` is given the value 30.',values={'stock': 30}),
   dict(line=2,text='Python looks up what `stock` holds right now, 30, and stores that value under `before` too.',values={'before': 30, 'stock': 30}),
   dict(line=3,text='Python works out the right side first: 30 - 8 is 22. Then 22 replaces 30 in `stock`. `before` isn’t on this line, so it still holds 30.',values={'before': 30, 'stock': 22}),
   dict(line=4,text='`print` shows both values, with a space between them.',prints='30 22')],
  expect='30 22\n',
  close='Now trace the exercise the same way. After each line, write down what every name holds.'),
 'v-string':dict(problem='Room numbers in a building are made by putting the floor number in front of the room number. What does this print?',
  source='floor = "2"\nroom = "15"\nprint(floor + room)\nprint(int(floor) + int(room))',
  steps=[
   dict(line=1,text='The quote marks make `floor` a string: the character 2, not the number two.',values={'floor': '2'}),
   dict(line=2,text='`room` is a string too: the characters 1 and 5.',values={'room': '15'}),
   dict(line=3,text='Both sides of `+` are strings, so `+` joins them: "2" then "15" makes "215". That’s the room number.',prints='215'),
   dict(line=4,text='`int( )` turns each string into a whole number first. Now both sides are numbers, so `+` adds: 2 + 15 is 17. Adding makes no sense for a room number, but it shows the difference.',prints='17')],
  expect='215\n17\n',
  close='In the exercise, look at each side of `+`. Are both in quote marks?'),
 'd-edge':dict(problem='A lift can carry up to 8 people. Exactly 8 get in. What does this print?',
  source='people = 8\nprint(people < 8)\nprint(people <= 8)',
  steps=[
   dict(line=1,text='`people` holds 8.',values={'people': 8}),
   dict(line=2,text='`<` means less than. A **comparison** like this gives one of two values: `True` or `False`. Is 8 less than 8? No, they’re equal, so it gives `False`.',prints='False'),
   dict(line=3,text='`<=` means less than or equal to. 8 is equal to 8, so this gives `True`.',prints='True')],
  expect='False\nTrue\n',
  close='At a boundary, the sign decides. `<` and `>` leave the boundary value out; `<=` and `>=` let it in. Now check each comparison in the exercise with `weeks` at exactly 18.',
  terms=['comparison']),
 'd-over':dict(problem='A parcel costs extra if it weighs more than 2 kg. Does a parcel of exactly 2 kg cost extra?',
  steps=[
   dict(text='Give the weight a name. Start with a value on the **boundary**, the point where the rule changes, because that’s where mistakes hide.',code='weight = 2'),
   dict(text='“More than 2” leaves 2 itself out, so use `>`. A comparison gives `True` or `False`, a kind of value called a **bool**.',code='weight > 2  # False'),
   dict(text='Store the answer and print it.',code='extra = weight > 2\nprint(extra)  # prints False'),
   dict(text='Check a value a little over the boundary too.',code='weight = 2.5\nprint(weight > 2)  # prints True')],
  expect='False\nTrue\n',
  close='In the exercise, decide first whether 18 itself is in or out. That tells you which sign to use.',
  terms=['boundary', 'bool'],
  bridge=True),
 'd-safe':dict(problem='A shop works out the average spent per visitor: takings divided by visitors. On a day with no visitors, there’s no average to give.',
  steps=[
   dict(text='Start with the awkward case: no visitors.',code='takings = 0\nvisitors = 0'),
   dict(text='Python can’t divide by zero, so this stops with a `ZeroDivisionError`.',code='takings / visitors',broken=True,fix=4,aside=True,error='ZeroDivisionError'),
   dict(text='So check for zero first. `==` asks whether two values are equal: one `=` stores a value, two ask a question.',code='visitors == 0  # True'),
   dict(text='`if` runs its indented lines only when its condition is true; otherwise the `else` lines run. **`None`** is Python’s value for “nothing here”. It’s more honest than 0, which would mean visitors spent nothing.',code='if visitors == 0:\n    average = None\nelse:\n    average = takings / visitors\nprint(average)  # prints None')],
  expect='None\n',
  close='In the exercise, handle zero first, in the same order: check, then divide.',
  terms=['None'],
  bridge=True),
 'd-eligibility':dict(problem='A library waives a late fee if the member is a child, or if the book is less than 3 days late.',
  steps=[
   dict(text='`child` holds `True` or `False`: a **bool**.',code='child = False\ndays_late = 2'),
   dict(text='**`or`** joins two conditions. The result is `True` if at least one side is `True`. Python works out the comparison `days_late < 3` first, then `or`.',code='waive = child or days_late < 3\nprint(waive)  # prints True'),
   dict(text='Check the case where neither side is true.',code='days_late = 5\nwaive = child or days_late < 3\nprint(waive)  # prints False')],
  expect='True\nFalse\n',
  close='In the exercise, either condition is enough on its own, as it is here.',
  terms=['bool', 'or'],
  bridge=True),
 'd-debug':dict(problem='A café’s code should say “hot drink” for tea or coffee, and “cold drink” for anything else. It says “hot drink” for juice.',
  steps=[
   dict(text='Run it with juice. It prints the wrong answer.',code='drink = "juice"\nif drink == "tea" or "coffee":\n    print("hot drink")  # prints hot drink\nelse:\n    print("cold drink")',broken=True,fix=4),
   dict(text='Test each side of `or` on its own. The left side is a comparison, and it’s false.',code='drink == "tea"  # False'),
   dict(text='The right side is only the text "coffee", not a comparison. In an `if`, any text with at least one character counts as true. So the whole condition is true, whatever the drink.'),
   dict(text='Fix it by comparing `drink` on both sides of `or`. Here’s the whole program, fixed. Now juice prints “cold drink”.',code='drink = "juice"\nif drink == "tea" or drink == "coffee":\n    print("hot drink")\nelse:\n    # prints cold drink\n    print("cold drink")',whole=True)],
  expect='cold drink\n',
  close='The exercise has the same kind of bug. Which side of its `or` isn’t a comparison?'),
 'd-classify':dict(problem='Sort a temperature into a band: "cold" up to 10 °C, "mild" above 10 up to 20, and "hot" above 20.',
  steps=[
   dict(text='Start with a value on a boundary, where mistakes hide.',code='temp = 20'),
   dict(text='Write the bands in order, lowest first. **`elif`** means “else if”: Python only tests it when every test above it was false. So by the time it tests `temp <= 20`, it already knows `temp` is over 10.',code='if temp <= 10:\n    band = "cold"\nelif temp <= 20:\n    band = "mild"\nelse:\n    band = "hot"\nprint(band)  # prints mild'),
   dict(text='`<=` lets 20 into "mild". Anything over 20 fails both tests, so `else` catches it and the band is "hot".')],
  expect='mild\n',
  close='In the exercise, use the same order: the lowest band first, then each upper limit.',
  terms=['elif'],
  bridge=True),
 'd-truth':dict(problem='A form has an optional note. Nothing was typed, so the note is empty. Which line prints?',
  source='note = ""\nif note:\n    print("note added")\nelse:\n    print("no note")',
  steps=[
   dict(line=1,text='Two quote marks with nothing between them make an **empty string**: text with no characters.',values={'note': ''}),
   dict(line=2,text='There’s no comparison here. Python asks whether `note` itself counts as true. Empty text counts as false; any text with at least one character counts as true.'),
   dict(line=5,text='The condition was false, so Python skips the `if` block and runs the `else` block.',prints='no note')],
  expect='no note\n',
  close='In the exercise, the value is the number 0. Ask the same question of it: does it count as `True`?',
  terms=['empty string']),
 'l-trace':dict(problem='A receipt has prices of 6, 2 and 9. This code adds up only some of them. What does it print?',
  source='spent = 0\nfor price in [6, 2, 9]:\n    if price >= 6:\n        spent += price\nprint(spent)',
  steps=[
   dict(line=1,text='`spent` starts at 0, before the loop.',values={'spent': 0}),
   dict(line=2,text='The **`for` loop** takes the first value from the list: `price` is 6.',values={'price': 6}),
   dict(line=3,text='Is 6 >= 6? Yes, so the indented line below runs.'),
   dict(line=4,text='**`+=`** adds to what the name already holds: 0 + 6 is 6.',values={'spent': 6}),
   dict(line=2,text='Next value: `price` is 2.',values={'price': 2}),
   dict(line=3,text='Is 2 >= 6? No, so line 4 is skipped this time.'),
   dict(line=2,text='Next value: `price` is 9.',values={'price': 9}),
   dict(line=3,text='Is 9 >= 6? Yes.'),
   dict(line=4,text='6 + 9 is 15.',values={'spent': 15}),
   dict(line=2,text='No values left, so the loop ends.'),
   dict(line=5,text='`print` isn’t indented, so it runs once, after the loop.',prints='15')],
  expect='15\n',
  close='Trace the exercise the same way. Each time a line changes a name, write down its new value.',
  terms=['`for` loop', '+=']),
 'l-order':dict(problem='Each "yes" on a quiz scores 2 points. Put these lines in order to work out the score.',
  lines=[
   ['answers = ["yes", "no", "yes"]', 'The list must exist before anything uses it.'],
   ['score = 0', 'The score starts at 0, before the loop. Inside the loop, it would go back to 0 every time round.'],
   ['for answer in answers:', 'It needs `answers` to exist, so it comes after line 1. It takes each answer in turn.'],
   ['    if answer == "yes":', 'Indented under the loop, so it’s checked once for each answer.'],
   ['        score += 2', 'Indented under the `if`, so only a "yes" adds points.'],
   ['print(score)', 'Not indented, so it runs once, after the loop has seen every answer. Inside the loop, it would print a running score each time.']],
  swappable=[[0, 1]],
  expect='4\n',
  close='In the exercise, ask the same two questions of each line: what must exist before it runs, and how many times should it run?'),
 'l-count':dict(problem='A sleep diary records the hours slept each night. How many nights were longer than 8 hours?',
  steps=[
   dict(text='Put the hours in a **list**: values in square brackets, separated by commas. Give the limit a name too, so the same lines work for any limit.',code='hours = [7, 9, 6, 10]\nlimit = 8'),
   dict(text='Start a **counter** at 0, before the loop. Outside the loop, it keeps its count; inside, it would go back to 0 every time round.',code='long_nights = 0'),
   dict(text='The loop visits each night. When the hours are over the limit, `+= 1` adds one to the counter.',code='for night in hours:\n    if night > limit:\n        long_nights += 1'),
   dict(text='Print after the loop, once every night has been counted.',code='print(long_nights)  # prints 2')],
  expect='2\n',
  close='If the list were empty, the loop would run no times and the counter would stay at 0. The exercise checks that case too.',
  terms=['list', 'counter'],
  bridge=True),
 'l-total':dict(problem='A reader logs the pages read each day. How many pages is that in total?',
  steps=[
   dict(text='A list of the pages read each day.',code='pages = [12, 30, 8]'),
   dict(text='Start the total at 0, before the loop.',code='pages_read = 0'),
   dict(text='Add each day’s pages. **`+=`** adds to what the name already holds.',code='for day in pages:\n    pages_read += day'),
   dict(text='Print after the loop, once every day has been added.',code='print(pages_read)  # prints 50')],
  expect='50\n',
  close='Starting at 0 also means an empty list gives 0.',
  terms=['+='],
  bridge=True),
 'l-filter':dict(problem='From a list of prices, keep only those under 5, in the order they appear.',
  steps=[
   dict(text='The prices to look through.',code='prices = [3, 8, 2, 5]'),
   dict(text='Start with an empty list, `[]`. The matching prices go into it.',code='cheap = []'),
   dict(text='**`.append( )`** adds a value to the end of a list. The loop visits the prices in order, so they stay in order.',code='for price in prices:\n    if price < 5:\n        cheap.append(price)'),
   dict(text='Use the new list only after the loop has finished.',code='print(cheap)  # prints [3, 2]')],
  expect='[3, 2]\n',
  close='5 isn’t under 5, so it stays out.',
  terms=['.append( )'],
  bridge=True),
 'l-debug':dict(problem='This should print the total distance walked, once, at the end. It prints three times.',
  steps=[
   dict(text='Run it. It prints 3, then 8, then 10. The `print` line is indented under the loop, so it runs every time round.',code='km = [3, 5, 2]\nwalked = 0\nfor day in km:\n    walked += day\n    # prints 3, then 8, then 10\n    print(walked)',broken=True),
   dict(text='Move `print` back out, level with `for`. Now it runs once, after the loop has added every day. Here’s the whole program, fixed.',code='km = [3, 5, 2]\nwalked = 0\nfor day in km:\n    walked += day\nprint(walked)  # prints 10',whole=True)],
  expect='10\n',
  close='In the exercise, look for the line that should run once, after the loop. `return` hands back a result and ends the function straight away, so where it sits matters even more. If `return` sat where this `print` is, the function would hand back 3 after the first day and stop.'),
 'l-first':dict(problem='Find the first temperature over 30 in a list, or None if there isn’t one.',
  steps=[
   dict(text='The temperatures, in the order they were taken.',code='temps = [18, 31, 35]'),
   dict(text='Start with **`None`**, Python’s value for “nothing here”. If no temperature is over 30, it’s still the answer at the end.',code='first_hot = None'),
   dict(text='When a match turns up, store it and stop. **`break`** leaves the loop straight away, so 35 is never looked at.',code='for temp in temps:\n    if temp > 30:\n        first_hot = temp\n        break'),
   dict(text='Print after the loop.',code='print(first_hot)  # prints 31')],
  expect='31\n',
  close='In a function, `return` does both jobs at once: it hands back the value and leaves the loop. Hand back `None` only after the loop has checked everything.',
  terms=['None', 'break']),
 'l-range':dict(problem='Print the step numbers on a staircase, from 1 to 4.',
  steps=[
   dict(text='**`range(start, stop)`** counts up from `start` but stops before `stop`: the stop number itself is left out. This prints 1, 2 and 3.',code='last = 4\nfor step in range(1, last):\n    # prints 1, then 2, then 3\n    print(step)'),
   dict(text='4 is missing. To include the last number, stop one later. Now it prints 1, 2, 3 and 4.',code='for step in range(1, last + 1):\n    # prints 1, then 2, then 3, then 4\n    print(step)')],
  expect='1\n2\n3\n1\n2\n3\n4\n',
  close='In the exercise, add each number to a total instead of printing it. If `last` were 0, `range(1, 1)` would have nothing in it, so a total would stay at 0.',
  terms=['range(start, stop)'],
  bridge=True),
 'l-enumerate':dict(problem='A sign-out sheet says "in" or "out" for each person. At which positions does it say "out"?',
  steps=[
   dict(text='The sheet, in order.',code='sheet = ["in", "out", "out"]'),
   dict(text='**`enumerate( )`** gives each item together with its **position**. Positions count from 0, so the first item is at position 0.',code='for position, mark in enumerate(sheet):\n    # prints 0 in, then 1 out, then 2 out\n    print(position, mark)'),
   dict(text='Collect the positions, not the marks. `.append( )` adds each one to the end of a new list.',code='out_at = []\nfor position, mark in enumerate(sheet):\n    if mark == "out":\n        out_at.append(position)\nprint(out_at)  # prints [1, 2]')],
  expect='0 in\n1 out\n2 out\n[1, 2]\n',
  close='In the exercise, collect each position where the wait is over 18.',
  terms=['enumerate( )', 'position'],
  bridge=True),
 'l-while':dict(problem='A 1000 ml jug fills 250 ml cups. How many cups can be poured?',
  steps=[
   dict(text='A **`while` loop** repeats while its condition is true. Here nothing inside the loop changes `jug`, so `jug >= 250` stays true and the loop never ends.',code='jug = 1000\ncups = 0\nwhile jug >= 250:\n    cups += 1',broken=True,aside=True,endless=True),
   dict(text='Each pour takes 250 ml from the jug. **`-=`** takes away from what the name holds. Now the condition becomes false after 4 pours.',code='jug = 1000\ncups = 0\nwhile jug >= 250:\n    cups += 1\n    jug -= 250\nprint(cups)  # prints 4',whole=True)],
  expect='4\n',
  close='In the exercise, find what should change each time round the loop.',
  terms=['`while` loop', '-=']),
 'l-skip':dict(problem='Add up quiz marks. A missing mark is stored as None and is left out. A mark of 0 is real, so it counts.',
  steps=[
   dict(text='The marks, with two missing.',code='marks = [6, None, 0, None, 2]'),
   dict(text='Start the points at 0, before the loop.',code='points = 0'),
   dict(text='**`is None`** asks whether a value is `None`. **`continue`** skips the rest of the loop’s lines for this value and moves on to the next one.',code='for mark in marks:\n    if mark is None:\n        continue\n    points += mark'),
   dict(text='Print after the loop.',code='print(points)  # prints 8')],
  expect='8\n',
  close='0 isn’t `None`, so it isn’t skipped: it’s added like any other mark.',
  terms=['is None', 'continue'],
  bridge=True),
 'c-alias':dict(problem='A shopping list is given a second name. Then "tea" is added using the second name. What does this print?',
  source='shopping = ["eggs", "milk"]\nbasket = shopping\nbasket.append("tea")\nprint(shopping)',
  steps=[
   dict(line=1,text='`shopping` holds a list of two strings.',values={'shopping': ['eggs', 'milk']}),
   dict(line=2,text='This doesn’t copy the list. It gives the same list a second name: `basket` and `shopping` now both point at one list.',values={'basket': ['eggs', 'milk']}),
   dict(line=3,text='`.append( )` adds "tea" to the end of that one list. Both names see the change, because there’s only one list.',values={'basket': ['eggs', 'milk', 'tea'], 'shopping': ['eggs', 'milk', 'tea']}),
   dict(line=4,text='`shopping` shows the list with "tea" in it.',prints="['eggs', 'milk', 'tea']")],
  expect="['eggs', 'milk', 'tea']\n",
  close='To get a separate list, copy it: `basket = shopping.copy()`. In the exercise, is `copy` a copy, or a second name?'),
 'c-copy':dict(problem='A team scored 5 and 7. Make a new list with a bonus round of 10 added, and keep the original scores as they were.',
  steps=[
   dict(text='`+` between two lists makes a **new list**: the items of the first, then the items of the second. Put the new item in square brackets, so it’s a list too.',code='scores = [5, 7]\nwith_bonus = scores + [10]\nprint(with_bonus)  # prints [5, 7, 10]'),
   dict(text='The original is unchanged, because `+` built a new list instead of changing `scores`.',code='print(scores)  # prints [5, 7]'),
   dict(text='It works for an empty list too, and still makes a new list.',code='[] + [10]  # [10]')],
  expect='[5, 7, 10]\n[5, 7]\n',
  close='`.append( )` would change the original list itself, so it isn’t the right tool here.',
  terms=['new list'],
  bridge=True),
 'c-lookup':dict(problem='A fruit stall keeps its stock in a dictionary. How many plums are there, when plums aren’t listed at all?',
  steps=[
   dict(text='A **dictionary** pairs each **key** with a value, inside curly brackets. Square brackets look up a key’s value.',code='stock = {"apples": 12, "pears": 4}\nstock["apples"]  # 12'),
   dict(text='Looking up a key that isn’t there stops Python with a `KeyError`.',code='stock["plums"]',broken=True,fix=3,aside=True,error='KeyError'),
   dict(text='**`.get(key, default)`** looks the key up and gives the default if it’s missing. Here, no plums means 0.',code='stock.get("plums", 0)  # 0\nstock.get("pears", 0)  # 4'),
   dict(text='An empty dictionary, `{}`, has no keys at all, so `.get` gives the default every time.',code='{}.get("apples", 0)  # 0')],
  expect='',
  close='In the exercise, the default for a missing key is 0, as it is here.',
  terms=['dictionary', 'key', '.get(key, default)'],
  bridge=True),
 'c-group':dict(problem='Each match record has a team and its goals. Add up the goals for each team.',
  steps=[
   dict(text='A list of dictionaries: one dictionary for each match. A long list can run over several lines inside its brackets.',code='matches = [{"team": "Reds", "goals": 2},\n           {"team": "Blues", "goals": 1},\n           {"team": "Reds", "goals": 3}]'),
   dict(text='Start with an empty dictionary. Each team will become a key, with its goals so far as the value.',code='tally = {}'),
   dict(text='For each match, read the team. `.get(team, 0)` gives that team’s goals so far, or 0 the first time it appears. Add this match’s goals and store the result under the team.',code='for match in matches:\n    team = match["team"]\n    so_far = tally.get(team, 0)\n    tally[team] = so_far + match["goals"]'),
   dict(text='The Reds played twice, so their goals were added together.',code='tally["Reds"]  # 5\ntally["Blues"]  # 1')],
  expect='',
  close='With no matches, the loop never runs and `tally` stays `{}`. The exercise checks that case too.',
  bridge=True),
 'c-unique':dict(problem='A car park records each car’s colour. Which colours appear, with each one listed once?',
  steps=[
   dict(text='The records, one dictionary per car.',code='cars = [{"colour": "red"},\n        {"colour": "blue"},\n        {"colour": "red"}]'),
   dict(text='A **set** holds each value only once. `set()` makes an empty one. (`{}` would make an empty dictionary instead.)',code='colours = set()'),
   dict(text='**`.add( )`** puts a value in a set. Adding "red" a second time changes nothing.',code='for car in cars:\n    colours.add(car["colour"])'),
   dict(text='Three cars, two colours. `in` asks whether a value is in the set.',code='print(len(colours))  # prints 2\n"blue" in colours  # True')],
  expect='2\n',
  close='A set has no order, so don’t rely on the order its values print in. With no cars, `colours` stays an empty set.',
  terms=['set', '.add( )'],
  bridge=True),
 'c-sort':dict(problem='Three runners logged their distances. Who ran furthest, and who came second?',
  steps=[
   dict(text='The distances, by runner.',code='runs = {"Ana": 5, "Ben": 12, "Cai": 8}'),
   dict(text='**`sorted( )`** makes a new list in order. Given a dictionary, it sorts the keys: here, the names, alphabetically.',code="sorted(runs)  # ['Ana', 'Ben', 'Cai']"),
   dict(text='To sort the names by their distances, use `key=`. `key=` tells `sorted` what to sort by (a different meaning from a dictionary’s keys): `key=runs.get` sorts each name by the value `runs.get` gives for it. `reverse=True` puts the largest first.',code="ranked = sorted(runs, key=runs.get,\n                reverse=True)\nranked  # ['Ben', 'Cai', 'Ana']"),
   dict(text='A **slice** takes part of a list. `ranked[:2]` means from the start, up to but not including position 2: the first two.',code="ranked[:2]  # ['Ben', 'Cai']"),
   dict(text='Asking for more than there are gives them all, and asking for none gives an empty list. `runs` itself is unchanged.',code="ranked[:10]  # ['Ben', 'Cai', 'Ana']\nranked[:0]  # []")],
  expect='',
  close='In the exercise, the number to keep is given to you, so slice with that name instead of a fixed number.',
  terms=['sorted( )', 'slice'],
  bridge=True),
 'c-filter':dict(problem='A shop’s orders each have an ID and a state. Keep the whole record for every order that’s still open, in order.',
  steps=[
   dict(text='The orders, one dictionary each.',code='orders = [{"id": 1, "state": "open"},\n          {"id": 2, "state": "sent"},\n          {"id": 3, "state": "open"}]'),
   dict(text='Start an empty list, then append each order whose state is "open". Append the whole order, not only its state, so every field is kept.',code='still_open = []\nfor order in orders:\n    if order["state"] == "open":\n        still_open.append(order)'),
   dict(text='Two orders are open, and the second one kept is order 3, with its ID still there.',code='print(len(still_open))  # prints 2\nstill_open[1]["id"]  # 3')],
  expect='2\n',
  close='With no orders, the loop never runs and the result is `[]`.',
  bridge=True),
 'c-slice':dict(problem='A phone shows the latest few messages, oldest first. Get the last two.',
  steps=[
   dict(text='A negative position counts from the end: `texts[-1]` is the last item.',code='texts = ["hi", "lunch?", "ok"]\ntexts[-1]  # "ok"'),
   dict(text='A slice with a negative start takes everything from there to the end, in the original order.',code="texts[-2:]  # ['lunch?', 'ok']"),
   dict(text='Asking for more items than there are gives the whole list, with no error. An empty list gives `[]` for any slice.',code="texts[-5:]  # ['hi', 'lunch?', 'ok']\n[][-2:]  # []"),
   dict(text='Watch out for 0. `-0` is the same as 0, so `texts[-0:]` is the whole list, not an empty one.',code="texts[-0:]  # ['hi', 'lunch?', 'ok']",broken=True),
   dict(text='So check for 0 first.',code='wanted = 0\nif wanted == 0:\n    latest_texts = []\nelse:\n    latest_texts = texts[-wanted:]\nprint(latest_texts)  # prints []')],
  expect='[]\n',
  close='The exercise checks all four cases: a normal number, 0, more than there are, and an empty list.',
  bridge=True),
 'c-tuple':dict(problem='A booking is stored as a pair: a city and a number of nights. Turn it into the text "Oslo for 3 nights".',
  steps=[
   dict(text='A **tuple** is like a list in round brackets, except it can’t be changed. It often holds a few values that belong together.',code='stay = ("Oslo", 3)'),
   dict(text='**Unpacking** gives each item its own name in one line. There must be one name for each item.',code='city, nights = stay\ncity  # "Oslo"\nnights  # 3'),
   dict(text='Build the text. `str( )` turns the number into text so `+` can join it, and `+=` adds more text to the end.',code='label = city + " for "\nlabel += str(nights) + " nights"\nprint(label)  # prints Oslo for 3 nights'),
   dict(text='A count of 0 works the same way.',code='str(0)  # "0"')],
  expect='Oslo for 3 nights\n',
  close='In the exercise, unpack the pair first, then build the sentence from the two names.',
  terms=['tuple', 'Unpacking'],
  bridge=True),
 'c-frequency':dict(problem='A staff room voted on tea or coffee. Count the votes for each drink.',
  steps=[
   dict(text='The votes, in the order they came in.',code='votes = ["tea", "coffee", "tea", "tea"]'),
   dict(text='Start with an empty dictionary. Each drink becomes a key, and its count is the value.',code='tally = {}'),
   dict(text='`.get(vote, 0)` gives the count so far, or 0 the first time a drink appears. Add 1, and store it back under that drink.',code='for vote in votes:\n    tally[vote] = tally.get(vote, 0) + 1'),
   dict(text='Tea got three votes and coffee one.',code='tally["tea"]  # 3\ntally["coffee"]  # 1')],
  expect='',
  close='With no votes, the loop never runs and the result is `{}`.',
  bridge=True),
 'f-return':dict(problem='This function greets someone, and the result is stored. What does this print?',
  source='def greet(name):\n    print("Hi " + name)\n\nreply = greet("Ola")\nprint(reply)',
  steps=[
   dict(line=1,text='`def` makes a function called `greet`. Nothing inside it runs yet.'),
   dict(line=4,text='This calls `greet` with "Ola", so Python jumps into the function. Inside it, `name` is "Ola".',values={'name': 'Ola'}),
   dict(line=2,text='This prints "Hi Ola". The function has no `return`, so when it ends it hands back **`None`**, and line 4 stores that in `reply`.',values={'reply': None},prints='Hi Ola'),
   dict(line=5,text='`reply` holds `None`, so that’s what prints.',prints='None')],
  expect='Hi Ola\nNone\n',
  close='`print` shows a value; `return` hands one back. In the exercise, which does `double` do?',
  terms=['`None`']),
 'f-mean':dict(problem='A film has ratings from several viewers. Write a function for the average rating, or `None` if there are no ratings yet.',
  steps=[
   dict(text='A **function** is a named set of steps. `def` starts it, and `ratings` is its **parameter**: the name for whatever value it’s given. `sum( )` adds up a list, `len( )` counts its items, and `return` hands the result back.',code='def average(ratings):\n    return sum(ratings) / len(ratings)'),
   dict(text='Call it with a list to get the answer back.',code='print(average([4, 5, 3]))  # prints 4.0'),
   dict(text='An empty list has a length of 0, so this divides by zero.',code='average([])',broken=True,aside=True,error='ZeroDivisionError'),
   dict(text='Check first. `not ratings` is true when the list is empty. Returning straight away means the division never runs.',code='def average(ratings):\n    if not ratings:\n        return None\n    return sum(ratings) / len(ratings)\n\nprint(average([4, 5, 3]))  # prints 4.0\nprint(average([]))  # prints None',whole=True)],
  expect='4.0\nNone\n',
  close='Averages can have decimals: ratings of 1 and 2 give 1.5. The exercise checks that, and the empty list.',
  terms=['function', 'parameter']),
 'f-default':dict(problem='This function should start a fresh bag each time it’s called without one. The second call still has the first item in it.',
  steps=[
   dict(text="Run it. The second call should give `['ink']`.",code='def add(item, bag=[]):\n    bag.append(item)\n    return bag\n\nprint(add("pen"))  # prints [\'pen\']\nprint(add("ink"))  # prints [\'pen\', \'ink\']',broken=True,fix=3),
   dict(text='Python makes a **default value** once, when it reads the `def` line, not on every call. So every call without its own bag shares that one list, and it keeps growing.'),
   dict(text='Use `None` as the default, and make a new list inside the function. `is None` asks whether no bag was given. Here’s the whole program, fixed. A bag that is given is still used.',code='def add(item, bag=None):\n    if bag is None:\n        bag = []\n    bag.append(item)\n    return bag\n\nprint(add("pen"))  # prints [\'pen\']\nprint(add("ink"))  # prints [\'ink\']\n# prints [\'a\', \'b\']\nprint(add("b", ["a"]))',whole=True)],
  expect="['pen']\n['ink']\n['a', 'b']\n",
  close='The exercise has the same problem. Look at its default value: when is it made?',
  terms=['default value']),
 'f-bands':dict(problem='Office labels look like "Floor 5 West". Keep the labels for floor 3 and up, in their original order, and ignore labels that aren’t floors.',
  steps=[
   dict(text='**`.split( )`** breaks text into a list of words. Positions count from 0, so the floor number is at 1. It’s still text until `int( )` turns it into a number.',code='label = "Floor 5 West"\nlabel.split()  # [\'Floor\', \'5\', \'West\']\nint(label.split()[1])  # 5'),
   dict(text='Not every label has a second word. "Lobby" splits into one word, so position 1 doesn’t exist.',code='"Lobby".split()[1]',broken=True,fix=4,aside=True,error='IndexError'),
   dict(text='So check the start first. **`.startswith( )`** asks whether text begins with something.',code='"Lobby".startswith("Floor ")  # False'),
   dict(text='Put it together: check the start, then the number. 3 counts, because the rule is 3 and up.',code='def upper_floors(labels):\n    kept = []\n    for label in labels:\n        if label.startswith("Floor "):\n            floor = int(label.split()[1])\n            if floor >= 3:\n                kept.append(label)\n    return kept\n\noffices = ["Lobby", "Floor 5 West",\n           "Floor 2 East", "Floor 3 East"]\n# prints [\'Floor 5 West\', \'Floor 3 East\']\nprint(upper_floors(offices))',whole=True)],
  expect="['Floor 5 West', 'Floor 3 East']\n",
  close='The labels stay in the order they came in, 5 before 3. If nothing matches, the function hands back `[]`.',
  terms=['.split( )', '.startswith( )']),
 'f-compose':dict(problem='Write a function that describes a receipt: how many items, how much was spent, and the average price.',
  steps=[
   dict(text='Work out each part on its own line, inside the function. Lines indented by four spaces belong to the function.',code='def receipt(prices):\n    items = len(prices)\n    spent = sum(prices)'),
   dict(text='Reuse `items` and `spent` for the average. An empty receipt has no average, so use `None`.',code='    if items == 0:\n        average = None\n    else:\n        average = spent / items'),
   dict(text='A function can hand back several results at once in a dictionary.',code='    return {"items": items,\n            "spent": spent,\n            "average": average}'),
   dict(text='Call it and look up one result. With no prices, items and spent are 0, and the average is `None`.',code='receipt([2, 4])["average"]  # 3.0\nreceipt([])["average"]  # None'),
   dict(text='Here’s the whole function in one block, with the two calls.',code='def receipt(prices):\n    items = len(prices)\n    spent = sum(prices)\n    if items == 0:\n        average = None\n    else:\n        average = spent / items\n    return {"items": items,\n            "spent": spent,\n            "average": average}\n\nreceipt([2, 4])["average"]  # 3.0\nreceipt([])["average"]  # None',whole=True)],
  expect='',
  close='In the exercise, give each part a name first, as here, then build the dictionary from those names.'),
 'f-scope':dict(problem='This function should give the percentage of seats booked. For 10 out of 20, it says 20.0 instead of 50.0.',
  steps=[
   dict(text='Run it.',code='seats = 50\n\ndef share(booked, capacity):\n    return booked / seats * 100\n\nprint(share(10, 20))  # prints 20.0',broken=True,fix=3),
   dict(text='Inside the function, `seats` isn’t a parameter, so Python looks outside and finds `seats = 50`, a **global**: a name made outside any function. The parameter `capacity` is never used.'),
   dict(text='Use the parameter. Here’s the whole program, fixed, without the global. It now gives the right answer for any input.',code='def share(booked, capacity):\n    return booked / capacity * 100\n\nprint(share(10, 20))  # prints 50.0\nprint(share(3, 12))  # prints 25.0',whole=True)],
  expect='50.0\n25.0\n',
  close='In the exercise, check each name inside the function: is it a parameter, or a global?',
  terms=['global']),
 'v-convert':dict(problem='A form gives a room’s width and length as text, such as "3" and "4". Work out the area.',
  steps=[
   dict(text='Text can’t be multiplied by text, so this stops with a `TypeError`.',code='"3" * "4"',broken=True,fix=3,aside=True,error='TypeError'),
   dict(text='`+` gives no error: it joins the text into "34". That’s worse than an error, because it looks like an answer. The exercise uses `+`, so watch for this.',code='"3" + "4"  # "34"',broken=True),
   dict(text='Turn each one into a number first with `int( )`.',code='int("3") * int("4")  # 12'),
   dict(text='As a function. `int( )` also reads a minus sign, and 0.',code='def area(width, length):\n    return int(width) * int(length)\n\nprint(area("3", "4"))  # prints 12\nint("-2")  # -2\nint("0")  # 0')],
  expect='12\n',
  close='In the exercise, convert both inputs before you add them.'),
 'v-label':dict(problem='Write a function that labels a hotel stay, like "Rome, 2 nights", for any town and number.',
  steps=[
   dict(text='An **f-string** fills values into text. Put `f` before the opening quote, and Python replaces anything in curly brackets `{ }` with its value. Numbers don’t need `str( )`.',code='place = "Oslo"\nstay = 3\nlabel = f"{place}, {stay} nights"\nlabel  # "Oslo, 3 nights"'),
   dict(text='Everything else inside the quotes appears exactly as typed, including the comma and spaces.',code='def stay_label(town, nights):\n    return f"{town}, {nights} nights"\n\n# prints Rome, 2 nights\nprint(stay_label("Rome", 2))')],
  expect='Rome, 2 nights\n',
  close='In the exercise, copy the punctuation and spaces of the required format exactly.',
  terms=['f-string']),
 'v-clean':dict(problem='People type email addresses with stray spaces and capitals. Tidy one up.',
  steps=[
   dict(text='A **method** is a function that belongs to a value; you call it with a dot. **`.strip( )`** removes spaces from both ends, but not from the middle.',code='typed = "  Sam@Mail.COM "\ntyped.strip()  # "Sam@Mail.COM"\n"  Den Haag ".strip()  # "Den Haag"'),
   dict(text='**`.lower( )`** makes every letter small. Methods can follow one another: strip first, then lower.',code='typed.strip().lower()  # "sam@mail.com"'),
   dict(text='String methods hand back new text. `typed` itself hasn’t changed.',code='typed  # "  Sam@Mail.COM "'),
   dict(text='Text that’s only spaces strips down to empty text.',code='"   ".strip()  # ""')],
  expect='',
  close='In the exercise, use both methods and hand back the result.',
  terms=['method', '.strip( )', '.lower( )']),
 'v-split':dict(problem='Dates are written like "4 June 2026". Get the year as a number.',
  steps=[
   dict(text='`.split( )` breaks the text into words.',code='date = "4 June 2026"\ndate.split()  # [\'4\', \'June\', \'2026\']'),
   dict(text='Positions count from 0, so the year is at position 2. It’s still text.',code='date.split()[2]  # "2026"'),
   dict(text='`int( )` turns it into a number. As a function, it works for any year, however many digits. `int( )` reads 0 too.',code='def year_of(when):\n    return int(when.split()[2])\n\nyear_of("4 June 2026")  # 2026\nint("0")  # 0')],
  expect='',
  close='In the exercise, the number is the second word, not the third. Which position is that?'),
 'v-format':dict(problem='Show a price with two decimal places, and a fraction as a percentage.',
  steps=[
   dict(text='After a colon inside the curly brackets, you can say how to show a number. `.2f` means two decimal places.',code='price = 4.5\nf"£{price:.2f}"  # "£4.50"'),
   dict(text='`%` shows a fraction as a percentage: it multiplies by 100 and adds the % sign. `.0` means no decimal places.',code='ratio = 0.5\nf"{ratio:.0%}"  # "50%"'),
   dict(text='Python rounds to the number of places you ask for, and 0 still gets its places.',code='f"{2 / 3:.2f}"  # "0.67"\nf"{0:.2f}"  # "0.00"')],
  expect='',
  close='In the exercise, the percentage needs exactly one decimal place. What goes between the colon and the `%`?'),
 'f-optional':dict(problem='Write a function that keeps the short words from a list. Short means under 5 letters, unless the caller asks for another limit.',
  steps=[
   dict(text='`limit=5` gives the parameter a **default value**: it’s used only when the caller leaves that argument out.',code='def keep_short(words, limit=5):\n    kept = []\n    for word in words:\n        if len(word) < limit:\n            kept.append(word)\n    return kept'),
   dict(text='Leave the limit out, and 5 is used.',code='sky = ["sun", "planet"]\nkeep_short(sky)  # [\'sun\']'),
   dict(text='Or give one, by position or by name. Naming it is called a **keyword argument**.',code="keep_short(sky, 7)  # ['sun', 'planet']\nkeep_short(sky, limit=3)  # []")],
  expect='',
  close='Inside the function, always use the parameter, never the number 5 itself. Then all three ways of calling it work.',
  terms=['default value', 'keyword argument']),
 'r-parse':dict(problem='A form asks for a temperature. Give back the number, or `None` if what was typed isn’t a number.',
  steps=[
   dict(text='`float( )` turns text into a decimal number. Text that isn’t a number makes it stop with a `ValueError`.',code='float("warm")',broken=True,fix=2,aside=True,error='ValueError'),
   dict(text='A **`try`** block runs code that might fail. If it raises the error named after **`except`**, Python runs the `except` block instead of stopping.',code='def read_temp(typed):\n    try:\n        return float(typed)\n    except ValueError:\n        return None'),
   dict(text='It handles numbers, other text, and spaces around a number.',code='read_temp("21.5")  # 21.5\nread_temp("warm")  # None\nread_temp(" 18 ")  # 18.0')],
  expect='',
  close='Name the error you expect. Catching every error would hide real mistakes. In the exercise, which error does `int( )` raise?',
  terms=['try', 'except']),
 'r-validate':dict(problem='A score must be a whole number from 0 to 10. Give it back if it is; otherwise stop with an error.',
  steps=[
   dict(text='**`raise`** stops the function with an error of your choice, and a message saying what was wrong. `type( )` gives a value’s type.',code='def check_score(score):\n    if type(score) is not int:\n        raise ValueError("not an int")\n    if score < 0 or score > 10:\n        raise ValueError("out of range")\n    return score'),
   dict(text='0 is on the boundary, and it’s allowed.',code='check_score(0)  # 0'),
   dict(text='Text that looks like a number is still text, so it’s refused.',code='check_score("7")',aside=True,error='ValueError'),
   dict(text='`True` and `False` count as 1 and 0 in some checks, but their type is `bool`, not `int`. So `type( )` refuses them.',code='type(True) is int  # False'),
   dict(text='Outside the range, it’s refused too.',code='check_score(11)',aside=True,error='ValueError')],
  expect='',
  close='The exercise checks 0, a positive number, a negative number, text and `True`.',
  terms=['raise']),
 'r-test':dict(problem='A bus pass is free from age 65. Write a test that catches a rule that gets the boundary wrong.',
  steps=[
   dict(text='**`assert`** checks that something is true. If it isn’t, Python stops with an `AssertionError`; if it is, nothing happens. `rule` is a function passed in, so the test can check any version.',code='def test_bus_pass(rule):\n    assert rule(64) is False\n    assert rule(65) is True'),
   dict(text='Test either side of the boundary: 64 and 65. A correct rule passes silently.',code='def correct(age):\n    return age >= 65\n\ntest_bus_pass(correct)'),
   dict(text='A rule using `>` instead of `>=` fails at 65, so the test catches it. Tests at 30 and 90 wouldn’t.',code='def wrong(age):\n    return age > 65\n\ntest_bus_pass(wrong)',aside=True,error='AssertionError')],
  expect='',
  close='In the exercise, the boundary is different. Which two values sit either side of it?',
  terms=['assert']),
 'r-average':dict(problem='Two schools report how many pupils passed: 3 of 4, and 9 of 36. What fraction passed overall?',
  steps=[
   dict(text='Run it. This adds up the two schools’ rates and averages them, as if each school had the same number of pupils. It says 0.5.',code='groups = [(3, 4), (9, 36)]\nrates = 0\nfor passed, pupils in groups:\n    rates += passed / pupils\nprint(rates / len(groups))  # prints 0.5',broken=True),
   dict(text='The bigger school should count for more. Overall, 12 of 40 pupils passed: 0.3. So add up the pupils who passed and all the pupils separately, then divide once. Here’s the whole program, fixed. With no pupils at all, there’s no rate, so it gives `None`.',code='groups = [(3, 4), (9, 36)]\npassed_all = 0\npupils_all = 0\nfor passed, pupils in groups:\n    passed_all += passed\n    pupils_all += pupils\nif pupils_all == 0:\n    rate = None\nelse:\n    rate = passed_all / pupils_all\nprint(rate)  # prints 0.3',whole=True)],
  expect='0.3\n',
  close='The exercise averages rates in the same way. Add the parts and the wholes separately instead.'),
 'r-exception':dict(problem='A queue has two people in it. What happens?',
  source='queue = ["Ada", "Ben"]\nprint(queue[0])\nprint(queue[2])',
  steps=[
   dict(line=1,text='`queue` holds two names, at positions 0 and 1.',values={'queue': ['Ada', 'Ben']}),
   dict(line=2,text='Position 0 is the first name.',prints='Ada'),
   dict(line=3,text='There’s no position 2. Python stops with an **`IndexError`**: a position that doesn’t exist in a list. Read the last line of the error first: it names the kind of error.',error='IndexError')],
  expect='Ada\n',
  error='IndexError',
  close='A dictionary is looked up by key, not by position. In the exercise, which kind of error would a missing key give?',
  terms=['IndexError']),
 'r-specific':dict(problem='This program catches one kind of error. What happens?',
  source='try:\n    number = int("ten")\nexcept ZeroDivisionError:\n    number = 0\nprint(number)',
  steps=[
   dict(line=1,text='`try` starts a block that might fail.'),
   dict(line=2,text='"ten" isn’t digits, so `int( )` fails with a `ValueError`.'),
   dict(line=3,text='Python checks the `except` line. It only catches `ZeroDivisionError`, not `ValueError`, so the error isn’t caught. The program stops with `ValueError`, and line 5 never runs.',error='ValueError')],
  expect='',
  error='ValueError',
  close='`except` only catches the error it names. In the exercise, which error does line 2 raise, and does the `except` line name it?'),
 'io-json':dict(problem='A weather service replies with JSON text. How much rain does it report?',
  steps=[
   dict(text='**JSON** is a way of writing data as text, so programs can send it to each other. It looks like a Python dictionary, but it’s a string. **`import json`** loads Python’s tools for it.',code='import json\n\nreply = \'{"city": "Leeds", "rain": 3}\'\ntype(reply) is str  # True'),
   dict(text='**`json.loads( )`** turns JSON text into Python values: here, a dictionary. Then look up a key as usual.',code='data = json.loads(reply)\ndata["rain"]  # 3'),
   dict(text='A 0 in the JSON stays 0, a real value.',code='json.loads(\'{"rain": 0}\')["rain"]  # 0')],
  expect='',
  close='In the exercise, load the text first, then look up its field.',
  terms=['JSON', '`import json`', '`json.loads( )`']),
 'io-csv':dict(problem='A café logs its visitors in CSV text, one row per day. How many visitors came in total?',
  steps=[
   dict(text='**CSV** is text where each line is a row and commas separate the columns. The first line names the columns. `import csv` loads Python’s CSV tools, and **`from io import StringIO`** brings in one tool, `StringIO`, from Python’s `io` tools.',code='import csv\nfrom io import StringIO\n\nlog = "day,visitors\\nMon,40\\nTue,25\\n"'),
   dict(text='**`StringIO( )`** lets text act like a file. **`csv.DictReader`** reads it a row at a time, each row a dictionary keyed by the column names. **`list( )`** collects every row into a list. Every value is text.',code='rows = list(csv.DictReader(StringIO(log)))\nrows[0]["visitors"]  # "40"'),
   dict(text='So turn each value into a number before adding it.',code='visitors = 0\nfor day in rows:\n    visitors += int(day["visitors"])\nprint(visitors)  # prints 65'),
   dict(text='Text with only the header line has no rows, so a total would stay 0.',code='header_only = StringIO("day,visitors\\n")\nlist(csv.DictReader(header_only))  # []')],
  expect='65\n',
  close='In the exercise, add the totals the same way, and hand back the number.',
  terms=['CSV', '`from io import StringIO`', '`StringIO( )`', '`csv.DictReader`', '`list( )`']),
 'io-write':dict(problem='Save a shopping note to a file, then change it.',
  steps=[
   dict(text='`note_path` is the file’s **path**: its name and where it’s kept. The file is made inside this page, not on your computer. **`open( )`** opens a file, and `"w"` means write: it creates the file, or replaces what’s in it. **UTF-8** is the standard way to store text, including letters like é. A **`with`** block closes the file when it ends, even if something goes wrong, and `as note` names the open file.',code='note_path = "/tmp/fieldwork-note.txt"\nwith open(note_path, "w",\n          encoding="utf-8") as note:\n    note.write("Buy milk")'),
   dict(text='Read it back to check. Without `"w"`, `open( )` reads.',code='with open(note_path,\n          encoding="utf-8") as note:\n    print(note.read())  # prints Buy milk'),
   dict(text='Writing again with `"w"` replaces the old text instead of adding to it.',code='with open(note_path, "w",\n          encoding="utf-8") as note:\n    note.write("Buy bread")\nwith open(note_path,\n          encoding="utf-8") as note:\n    print(note.read())  # prints Buy bread')],
  expect='Buy milk\nBuy bread\n',
  close='In the exercise, write the message inside a `with` block. The function doesn’t need to hand anything back.',
  terms=['path', '`open( )`', 'UTF-8', '`with`']),
 'io-roundtrip':dict(problem='A game saves its settings as JSON. The same settings should always give exactly the same text.',
  steps=[
   dict(text='**`json.dumps( )`** turns Python values into JSON text. `sort_keys=True` puts the keys in alphabetical order. In JSON, `True` is written `true`.',code='import json\n\nsettings = {"volume": 7, "music": True}\nsaved = json.dumps(settings,\n                   sort_keys=True)\n# prints {"music": true, "volume": 7}\nprint(saved)'),
   dict(text='Loading the text gives back an equal dictionary: a **round trip**.',code='json.loads(saved) == settings  # True'),
   dict(text='Without sorting, the keys come out in the order they were added. So the same settings, added in another order, give different text.',code='same = {"music": True, "volume": 7}\nsame == settings  # True\n# prints {"music": true, "volume": 7}\nprint(json.dumps(same))\n# prints {"volume": 7, "music": true}\nprint(json.dumps(settings))')],
  expect='{"music": true, "volume": 7}\n{"music": true, "volume": 7}\n{"volume": 7, "music": true}\n',
  close='In the exercise, hand back the text from `json.dumps( )` with sorted keys.',
  terms=['`json.dumps( )`', 'round trip']),
 'io-main':dict(problem='A game’s file prints a line, then checks how it was started. Run it directly: what does it print?',
  source='print("setting up")\n\nif __name__ == "__main__":\n    print("starting the game")',
  steps=[
   dict(line=1,text='This line runs whenever the file is loaded.',prints='setting up'),
   dict(line=3,text='**`__name__`** is a name Python sets for every file. When you run the file itself, it holds `"__main__"`, so this is `True`.'),
   dict(line=4,text='So the indented line runs too.',prints='starting the game')],
  expect='setting up\nstarting the game\n',
  close='When another file imports this one, `__name__` holds this file’s own name instead. In the exercise, is the `if` `True` or `False`?',
  terms=['`__name__`']),
 'io-lines':dict(problem='A guest list file has spaces around some names and an empty line. Read the names, tidied, without the blanks.',
  steps=[
   dict(text='First, a small file to read: spaces around the names and an empty line in the middle.',code='guests_path = "/tmp/fieldwork-guests.txt"\nwith open(guests_path, "w",\n          encoding="utf-8") as out:\n    out.write(" Ada \\n\\n Ben\\n")'),
   dict(text='A file opened for reading can be looped over one line at a time. Each line ends with a line break, which `.strip( )` removes along with the spaces. Empty text counts as false, so `if tidy:` skips the blank line.',code='names = []\nwith open(guests_path,\n          encoding="utf-8") as guests:\n    for entry in guests:\n        tidy = entry.strip()\n        if tidy:\n            names.append(tidy)\nprint(names)  # prints [\'Ada\', \'Ben\']')],
  expect="['Ada', 'Ben']\n",
  close='An empty file has no lines, so the list stays empty. In the exercise, hand back the list once the file is read.'),
 'o-class':dict(problem='Make a piggy bank that remembers how much is saved, where every bank keeps its own amount.',
  steps=[
   dict(text='A **class** describes a kind of object. **`__init__`** runs when a new object is made. **`self`** is that object, so `self.saved = 0` gives each new bank its own `saved`, starting at 0.',code='class PiggyBank:\n    def __init__(self):\n        self.saved = 0'),
   dict(text='A function inside a class is a **method**. `deposit` adds to this bank’s own `saved`. It goes inside the class, indented like `__init__`.',code='    def deposit(self, coins):\n        self.saved += coins'),
   dict(text='Here’s the whole class, used for two banks. Calling `PiggyBank()` makes a new bank. In `mine.deposit(5)`, Python passes `mine` as `self` for you, so you give only `coins`. Each bank keeps its own amount.',code='class PiggyBank:\n    def __init__(self):\n        self.saved = 0\n\n    def deposit(self, coins):\n        self.saved += coins\n\nmine = PiggyBank()\nyours = PiggyBank()\nmine.deposit(5)\nmine.deposit(2)\nmine.saved  # 7\nyours.saved  # 0',whole=True)],
  expect='',
  close='In the exercise, a new counter starts at 0, and adding to one mustn’t change another.',
  terms=['class', '`__init__`', '`self`', 'method']),
 'o-comp':dict(problem='From a list of words, get the length of each word longer than 2 letters, in order.',
  steps=[
   dict(text='With a loop, which you already know.',code='words = ["a", "tree", "is", "green"]\nby_loop = []\nfor word in words:\n    if len(word) > 2:\n        by_loop.append(len(word))\nby_loop  # [4, 5]'),
   dict(text='A **list comprehension** builds the same list in one expression: what goes in the list, then the `for` part, then an optional `if` part that decides which items count. Inside its brackets it can run over several lines, which often reads more clearly.',code='sizes = [len(word)\n         for word in words\n         if len(word) > 2]\nsizes  # [4, 5]'),
   dict(text='An empty list gives an empty list.',code='[len(word) for word in []]  # []')],
  expect='',
  close='In the exercise, what goes in the list, and which waits count?',
  terms=['list comprehension']),
 'o-generator':dict(problem='Hand back the names that start with A, one at a time, only when asked.',
  steps=[
   dict(text='**`yield`** hands back one value and pauses the function there. A function with `yield` is a **generator**: calling it doesn’t run it yet.',code='def starts_with_a(names):\n    for name in names:\n        if name.startswith("A"):\n            yield name'),
   dict(text='Calling it gives a generator object. Nothing has been checked yet.',code='people = ["Ada", "Ben", "Al"]\nfound = starts_with_a(people)\n# prints <class \'generator\'>\nprint(type(found))'),
   dict(text='**`next( )`** asks for the next value; `list( )` collects all the rest.',code='next(found)  # "Ada"\nlist(found)  # [\'Al\']'),
   dict(text='With nothing to look through, there’s nothing to hand back.',code='list(starts_with_a([]))  # []')],
  expect="<class 'generator'>\n",
  close='In the exercise, `yield` each wait over 18 instead of building a list.',
  terms=['`yield`', 'generator', '`next( )`']),
 'o-hint':dict(problem='This function’s hint says it takes a whole number. What happens when it’s given text?',
  source='def label(code: int) -> str:\n    return "Room " + str(code)\n\nname = label("B4")\nprint(name)',
  steps=[
   dict(line=1,text='`code: int` and `-> str` are **type hints**: notes saying `code` should be a whole number and the result text. Python doesn’t check them.'),
   dict(line=4,text='This calls `label` with "B4", which is text. Python doesn’t stop: the hint is only a note.',values={'code': 'B4'}),
   dict(line=2,text='`str(code)` is still "B4", so the function hands back "Room B4", and line 4 stores it in `name`.',values={'name': 'Room B4'}),
   dict(line=5,text='It prints the label, with no error.',prints='Room B4')],
  expect='Room B4\n',
  close='Hints help people and tools read code, but Python runs it the same either way. In the exercise, what does `echo` hand back?',
  terms=['type hints']),
 'o-zip':dict(problem='Mark a quiz: compare the given answers with the right ones, and count how many match.',
  steps=[
   dict(text='**`zip( )`** pairs up two lists position by position.',code='given = ["a", "c", "b"]\nright = ["a", "b", "b"]\n# [(\'a\', \'a\'), (\'c\', \'b\'), (\'b\', \'b\')]\nlist(zip(given, right))'),
   dict(text='Loop over the pairs, and count the ones that match.',code='score = 0\nfor mine, answer in zip(given, right):\n    if mine == answer:\n        score += 1\nscore  # 2'),
   dict(text='Empty lists make no pairs, so the count stays 0.',code='list(zip([], []))  # []')],
  expect='',
  close='In the exercise, count the pairs that differ instead; when every pair matches, that count is 0.',
  terms=['`zip( )`']),
 'pd-filter':dict(problem='A library’s loans are in a table. Keep only the books that are still out, with every column.',
  steps=[
   dict(text='**pandas** is a library for working with tables. **`import pandas as pd`** loads it under the short name `pd`. A **DataFrame** is a table: each key becomes a column, and each list holds that column’s values.',code='import pandas as pd\n\nloans = pd.DataFrame({\n    "book": ["Emma", "Dune", "Kim"],\n    "status": ["out", "back", "out"]})'),
   dict(text='Comparing a column with a value checks every row. The result is a column of `True` and `False`, called a **mask**. **`.tolist( )`** turns a column into a plain list, so you can see its values.',code='# [True, False, True]\n(loans["status"] == "out").tolist()'),
   dict(text='Put the mask in square brackets to keep only the `True` rows, with all their columns.',code='out_now = loans[loans["status"] == "out"]\n# [\'Emma\', \'Kim\']\nout_now["book"].tolist()'),
   dict(text='`loans` itself still has all 3 rows: the mask makes a new table.',code='len(loans)  # 3')],
  expect='',
  close='An empty table gives an empty result. In the exercise, the column to compare is "RTT Part Type".',
  terms=['pandas', '`import pandas as pd`', 'DataFrame', 'mask', '`.tolist( )`']),
 'pd-group':dict(problem='A shop chain’s sales table ends with an "All" row, the total of the others. Add up sales for each shop.',
  steps=[
   dict(text='The last row is already a total. Adding it in again would count every sale twice.',code='import pandas as pd\n\nsales = pd.DataFrame({\n    "shop": ["Ely", "Hull", "Ely", "All"],\n    "sold": [5, 2, 4, 11]})'),
   dict(text='So remove it first.',code='shops = sales[sales["shop"] != "All"]\nlen(shops)  # 3'),
   dict(text='**`groupby( )`** gathers the rows for each shop. `["sold"].sum()` adds each shop’s sales, and `.to_dict()` makes a dictionary.',code='by_shop = shops.groupby("shop")["sold"]\n# {\'Ely\': 9, \'Hull\': 2}\nby_shop.sum().to_dict()')],
  expect='',
  close='With a single shop, you get a one-entry dictionary. In the exercise, the total row’s name is "Total".',
  terms=['`groupby( )`']),
 'pd-axis':dict(problem='A table holds two test scores for each pupil. Each pupil’s total should be 13 and 17; the code gives 14 and 16.',
  steps=[
   dict(text='Run it. Each row is one pupil. **`axis=0`** adds down each column, giving one total per subject, not per pupil.',code='import pandas as pd\n\nscores = pd.DataFrame({"maths": [6, 8],\n                       "art": [7, 9]})\n# prints [14, 16]\nprint(scores.sum(axis=0).tolist())',broken=True),
   dict(text='**`axis=1`** adds across each row instead: one total per pupil. Here’s the whole program, fixed. With one pupil, there’d be one total.',code='import pandas as pd\n\nscores = pd.DataFrame({"maths": [6, 8],\n                       "art": [7, 9]})\n# prints [13, 17]\nprint(scores.sum(axis=1).tolist())',whole=True)],
  expect='[13, 17]\n',
  close='The exercise has the same mix-up. Which way should it add?',
  terms=['`axis=0`', '`axis=1`']),
 'pd-missing':dict(problem='A weather station missed some readings. How many are missing?',
  steps=[
   dict(text='Missing readings show as **NaN**, short for “not a number”. `float("nan")` makes a NaN directly, and pandas turns `None` into NaN too. 0 is a real reading, not a missing one.',code='import pandas as pd\n\nreadings = pd.DataFrame({\n    "temp": [0, None, 5, float("nan")]})'),
   dict(text='**`.isna( )`** marks each missing entry `True`.',code='# [False, True, False, True]\nreadings["temp"].isna().tolist()'),
   dict(text='Adding the marks counts the `True`s. `int( )` turns pandas’ number into a plain whole number.',code='int(readings["temp"].isna().sum())  # 2'),
   dict(text='With nothing missing, the count is 0.',code='full = pd.DataFrame({"temp": [1, 2]})\nint(full["temp"].isna().sum())  # 0')],
  expect='',
  close='In the exercise, count the missing entries in the "total" column the same way.',
  terms=['NaN', '`.isna( )`']),
 'pd-rate':dict(problem='Exam results are in rows by group. Work out each group’s pass rate from the pooled counts. A group where nobody sat has no rate.',
  steps=[
   dict(text='Each row is one exam sitting. Group B had nobody sit.',code='import pandas as pd\n\nresults = pd.DataFrame({\n    "group": ["A", "A", "B"],\n    "passed": [3, 9, 0],\n    "sat": [4, 36, 0]})'),
   dict(text='Add each group’s passes and sittings separately, so bigger sittings count for more. Two sets of square brackets pick more than one column: the inner pair is a list of column names.',code='by_group = results.groupby("group")\nboth = by_group[["passed", "sat"]]\ntotals = both.sum()'),
   dict(text='**`.iterrows( )`** goes through a table a row at a time, giving each row’s label and its values. Divide once per group, and use `None` where nobody sat. **`float( )`** turns pandas’ number into a plain one, as `int( )` did.',code='rates = {}\nfor group, sums in totals.iterrows():\n    sat = sums["sat"]\n    if sat == 0:\n        rates[group] = None\n    else:\n        share = sums["passed"] / sat\n        rates[group] = float(share)\n# prints {\'A\': 0.3, \'B\': None}\nprint(rates)')],
  expect="{'A': 0.3, 'B': None}\n",
  close='Group A is 12 out of 40, not the average of 3 out of 4 and 9 out of 36. The exercise checks both the pooled rate and a zero total.',
  terms=['`.iterrows( )`', '`float( )`']),
 'ml-accuracy':dict(problem='A forecaster said "wet" or "dry" for five days. How often were they right?',
  steps=[
   dict(text='Each position is one day: what the weather was, then what was forecast.',code='weather = ["wet", "dry", "wet",\n           "wet", "wet"]\nforecast = ["wet", "dry", "dry",\n            "wet", "dry"]'),
   dict(text='Count the days where the two match.',code='hits = 0\nfor was, said in zip(weather, forecast):\n    if was == said:\n        hits += 1\nhits  # 3'),
   dict(text='**Accuracy** is the share that matched: the matches divided by how many there were.',code='hits / len(weather)  # 0.6'),
   dict(text='As a function. With no days at all there’s nothing to divide by, so it hands back `None`. All wrong is a real score: 0.',code='def match_rate(truths, guesses):\n    if not truths:\n        return None\n    hits = 0\n    for was, said in zip(truths, guesses):\n        if was == said:\n            hits += 1\n    return hits / len(truths)\n\nmatch_rate(weather, forecast)  # 0.6\nmatch_rate(["dry"], ["wet"])  # 0.0\nmatch_rate([], [])  # None')],
  expect='',
  close='In the exercise, the labels are 0 and 1, and the empty case hands back `None` in the same way.',
  terms=['Accuracy']),
 'ml-baseline':dict(problem='Most emails are not spam. How often would a filter be right if it always said "ok"?',
  steps=[
   dict(text='A **baseline** is the simplest guess there is. A real model is only worth using if it beats it. The simplest guess here is always the most common label.',code='emails = ["ok", "ok", "spam", "ok", "ok"]'),
   dict(text='**`.count( )`** counts how many times a value appears in a list.',code='emails.count("ok")  # 4\nemails.count("spam")  # 1'),
   dict(text='Always guessing the most common label gets that many right. So a spam filter that’s right 80% of the time here is no better than one that always says "ok".',code='most = max(emails.count("ok"),\n           emails.count("spam"))\nmost / len(emails)  # 0.8'),
   dict(text='As a function. When the labels are tied, the baseline gets half right. With no labels, there’s no baseline, so it hands back `None`.',code='def baseline(marks):\n    if not marks:\n        return None\n    most = max(marks.count("ok"),\n               marks.count("spam"))\n    return most / len(marks)\n\nbaseline(emails)  # 0.8\nbaseline(["ok", "spam"])  # 0.5\nbaseline([])  # None')],
  expect='',
  close='In the exercise, the labels are 0 and 1, so count those.',
  terms=['baseline', '`.count( )`']),
 'ml-leak':dict(problem='Before a model sees numbers, each one is measured from an average. Should that average include the test data?',
  source='train = [1, 2]\ntest = [6]\naverage = sum(train) / len(train)\nprint(test[0] - average)\nboth = train + test\nleaky = sum(both) / len(both)\nprint(test[0] - leaky)',
  steps=[
   dict(line=1,text='The **training data**: the values used to work things out.',values={'train': [1, 2]}),
   dict(line=2,text='The **test data** is kept apart, to check how things go on values that weren’t used.',values={'test': [6]}),
   dict(line=3,text='Getting data ready is called **preprocessing**. Here it works out the average from the training data only.',values={'average': 1.5}),
   dict(line=4,text='The test value is measured from that average.',prints='4.5'),
   dict(line=5,text='Now the wrong way: put the test value in with the training values.',values={'both': [1, 2, 6]}),
   dict(line=6,text='An average that includes the test value is a **leak**: the test data has leaked into the preparation.',values={'leaky': 3.0}),
   dict(line=7,text='The test value has pulled the average towards itself, so it looks closer to the training data than it really is. The test looks easier than new data would be.',prints='3.0')],
  expect='4.5\n3.0\n',
  close='In the exercise, which order works out the preprocessing from the training data only, before the test set is used?',
  terms=['training data', 'test data', 'preprocessing', 'leak']),
 'ml-precision':dict(problem='A metal detector beeps when it thinks there’s treasure, and every beep means digging. When it beeps, how often is there really treasure?',
  steps=[
   dict(text='**Precision** asks: of the times it said yes, how often was it right? 1 means yes and 0 means no. A yes is called a **positive**, and a yes that was right is a **true positive**.',code='treasure = [1, 0, 1, 0, 1]\nbeeped = [1, 1, 1, 0, 1]'),
   dict(text='It said yes 4 times.',code='beeped.count(1)  # 4'),
   dict(text='Count the times there really was treasure and it beeped: both are 1.',code='right = 0\nfor real, said in zip(treasure, beeped):\n    if real == 1 and said == 1:\n        right += 1\nright  # 3'),
   dict(text='Precision is the true positives out of the times it said yes.',code='right / beeped.count(1)  # 0.75'),
   dict(text='As a function. If it never beeped, there’s nothing to divide by, so it hands back `None`. Right every time gives 1.0.',code='def beep_precision(truth, beeps):\n    said_yes = beeps.count(1)\n    if said_yes == 0:\n        return None\n    right = 0\n    for real, said in zip(truth, beeps):\n        if real == 1 and said == 1:\n            right += 1\n    return right / said_yes\n\nbeep_precision(treasure, beeped)  # 0.75\nbeep_precision([1, 0], [0, 0])  # None\nbeep_precision([1], [1])  # 1.0')],
  expect='',
  close='In the exercise, divide by the predicted positives, as here.',
  terms=['Precision', 'positive', 'true positive']),
 'ml-recall':dict(problem='A smoke alarm should sound for every fire. Of the real fires, how many did it catch?',
  steps=[
   dict(text='**Recall** asks: of the real yeses, how many were found? It divides by the real ones, not by the times it said yes.',code='fire = [1, 0, 1, 1, 1]\nalarm = [1, 1, 0, 0, 1]'),
   dict(text='There were 4 real fires.',code='fire.count(1)  # 4'),
   dict(text='Count the fires where the alarm sounded.',code='caught = 0\nfor real, sounded in zip(fire, alarm):\n    if real == 1 and sounded == 1:\n        caught += 1\ncaught  # 2'),
   dict(text='Recall is the fires caught out of all the real fires. The alarm that sounded with no fire doesn’t change recall, which only looks at the real fires. That false alarm is what precision measures.',code='caught / fire.count(1)  # 0.5'),
   dict(text='As a function. With no real fires, there’s nothing to divide by, so it hands back `None`. Missing every fire gives 0.0.',code='def catch_rate(truth, said):\n    fires = truth.count(1)\n    if fires == 0:\n        return None\n    caught = 0\n    for real, sounded in zip(truth, said):\n        if real == 1 and sounded == 1:\n            caught += 1\n    return caught / fires\n\ncatch_rate(fire, alarm)  # 0.5\ncatch_rate([0, 0], [1, 0])  # None\ncatch_rate([1, 1], [0, 0])  # 0.0')],
  expect='',
  close='In the exercise, keep the same count of true positives, and divide by the actual positives.',
  terms=['Recall']),
 'ai-validate':dict(problem='A sorting robot reports where it put an item and how heavy it was. Check its report before trusting it.',
  steps=[
   dict(text='Check the outer shape first. **`isinstance( )`** asks whether a value is a certain type. Anything that isn’t a dictionary is invalid, and checking it first means the later lines can safely use `.get( )`.',code='bins = ("paper", "glass")\n\ndef valid_item(item):\n    if not isinstance(item, dict):\n        return False'),
   dict(text='`.get( )` gives `None` for a missing key, so a missing bin fails here too.',code='    if item.get("bin") not in bins:\n        return False'),
   dict(text='The weight’s type must be exactly `int` or `float`. That leaves out `True` and `False`, which `isinstance( )` would count as whole numbers.',code='    weight = item.get("weight")\n    if type(weight) not in (int, float):\n        return False'),
   dict(text='`0 <= weight <= 10` checks both ends at once.',code='    return 0 <= weight <= 10'),
   dict(text='Here’s the whole check, tried on good and bad reports.',code='bins = ("paper", "glass")\n\ndef valid_item(item):\n    if not isinstance(item, dict):\n        return False\n    if item.get("bin") not in bins:\n        return False\n    weight = item.get("weight")\n    if type(weight) not in (int, float):\n        return False\n    return 0 <= weight <= 10\n\ngood = {"bin": "paper", "weight": 2.5}\nvalid_item(good)  # True\nvalid_item({"bin": "paper"})  # False\nvalid_item(None)  # False\nodd = {"bin": "glass", "weight": True}\nvalid_item(odd)  # False\nheavy = {"bin": "paper", "weight": 12}\nvalid_item(heavy)  # False',whole=True)],
  expect='',
  close='The exercise checks the same five cases: a valid result, a missing field, the wrong shape, a bool, and a number out of range.',
  terms=['`isinstance( )`']),
 'ai-evaluate':dict(problem='Test a spell checker: compare its suggestions with the right words, and report the results together.',
  steps=[
   dict(text='Count how many words were checked and how many it got right.',code='def report(wanted, given):\n    checked = len(wanted)\n    right = 0\n    for want, got in zip(wanted, given):\n        if want == got:\n            right += 1'),
   dict(text='With nothing checked, there’s no share to give, so use `None`.',code='    if checked == 0:\n        share = None\n    else:\n        share = right / checked'),
   dict(text='Hand back the three results together in a dictionary.',code='    return {"right": right,\n            "checked": checked,\n            "share": share}'),
   dict(text='Here’s the whole function, tried on two words and on none.',code='def report(wanted, given):\n    checked = len(wanted)\n    right = 0\n    for want, got in zip(wanted, given):\n        if want == got:\n            right += 1\n    if checked == 0:\n        share = None\n    else:\n        share = right / checked\n    return {"right": right,\n            "checked": checked,\n            "share": share}\n\nwords = ["cat", "dog"]\ntyped = ["cat", "dot"]\n# {\'right\': 1, \'checked\': 2, \'share\': 0.5}\nreport(words, typed)\nreport([], [])["share"]  # None',whole=True)],
  expect='',
  close='In the exercise, the keys are "correct", "total" and "accuracy".'),
 'ai-normalise':dict(problem='A quiz asks for a colour, and people type it in all sorts of ways. Tidy the answer, and accept only "red" or "blue".',
  steps=[
   dict(text='Clean first: strip the spaces and make it lower case.',code='" Red ".strip().lower()  # "red"'),
   dict(text='Then check it against the answers you accept. Cleaning and checking are separate jobs.',code='"green" in ("red", "blue")  # False'),
   dict(text='As a function. Anything else hands back `None`.',code='def tidy_colour(answer):\n    cleaned = answer.strip().lower()\n    if cleaned in ("red", "blue"):\n        return cleaned\n    return None\n\ntidy_colour(" BLUE ")  # "blue"\ntidy_colour("Red")  # "red"\ntidy_colour("Green")  # None',whole=True)],
  expect='',
  close='In the exercise, the two labels to accept are "yes" and "no".'),
 'ai-cost':dict(problem='A print shop charges £40 per 1,000 colour pages and £5 per 1,000 plain pages. What do 250 colour and 600 plain pages cost?',
  steps=[
   dict(text='A price **per 1,000** is for a thousand pages, so divide the page count by 1,000 before using the price.',code='250 / 1000 * 40  # 10.0'),
   dict(text='The same for the plain pages.',code='600 / 1000 * 5  # 3.0'),
   dict(text='Add the two parts. As a function, it works for any page counts, including none.',code='def print_cost(colour, plain):\n    colour_part = colour / 1000 * 40\n    plain_part = plain / 1000 * 5\n    return colour_part + plain_part\n\nprint_cost(250, 600)  # 13.0\nprint_cost(0, 0)  # 0.0')],
  expect='',
  close='A **token** is a small piece of text, often part of a word. AI models count what they read and write in tokens, and prices are often given per million. In the exercise, the prices are per million, so divide by 1,000,000. Python lets you write it as `1_000_000`, with underscores to make it easier to read.',
  terms=['per 1,000', 'token']),
 'ai-holdout':dict(problem='A rule was tuned until it passed the example "yep". What happens with a word it hasn’t seen?',
  source='def is_yes(text):\n    return text in ("yes", "yep")\n\ntuned = is_yes("yep")\nfresh = is_yes("yeah")\nprint(tuned, fresh)',
  steps=[
   dict(line=1,text='**Tuning** means changing something until it passes your examples. This rule was tuned until it passed "yep": an answer counts as yes if it’s one of the words in its list.'),
   dict(line=4,text='This checks "yep", an example it was tuned to pass.',values={'text': 'yep'}),
   dict(line=2,text='"yep" is in the list, so it hands back `True`, stored in `tuned`.',values={'tuned': True}),
   dict(line=5,text='Now a new word it has never seen: "yeah".',values={'text': 'yeah'}),
   dict(line=2,text='"yeah" isn’t in the list, so it hands back `False`, stored in `fresh`.',values={'fresh': False}),
   dict(line=6,text='Perfect on what it was tuned on, wrong on something new.',prints='True False')],
  expect='True False\n',
  close='A score on the examples you tuned with can’t show whether a rule **generalises**: does well on cases it wasn’t tuned on. Examples kept aside and used once can. In the exercise, which step does that?',
  terms=['Tuning', 'generalises']),
}
for task in tasks:
 if task['id'] in WORKED: task['workedExample']=WORKED[task['id']]
# A trace shows each value as Python would. JSON can't carry that: 3.0 would reach the page as 3.
def shown(value): return '"%s"' % value if isinstance(value, str) else repr(value)
for task in tasks:
 for step in task.get('workedExample', {}).get('steps', []) if task['type'] == 'predict' else []:
  if step.get('values'): step['shown']={k:shown(v) for k,v in step['values'].items()}

# A small diagnostic spans core skills; it informs the recommendation without claiming retention.
diag=['v-trace','d-edge','l-count','c-lookup','f-mean','r-test','io-json','pd-filter']
for task in tasks:
 if task['type'] in ('code', 'debug') and not task.get('check'):
  task['explanation'] = explanations[task['id']]
 if task['type'] == 'parsons': task['acceptedOrders'] = [list(range(len(task['lines']))), [1, 0] + list(range(2, len(task['lines'])))]
 if task.get('packages') and 'pandas' in task['packages'] and not task['solution'].startswith('import pandas'):
  task['solution'] = 'import pandas as pd\n' + task['solution']
 if task['id'] == 'v-rate': task['solution'] = 'total = 240\nlate = 60\n' + task['solution']
# Chapter steps: Read screens with one runnable example each, and Try exercises where the
# learner changes one thing. Neither records progress.
STEPS={
 'basics':{'done':'You’ve run code, changed it and fixed an error. Chapter 1 gives values names, so you can use them again.','read':[
  {'title':'What a program is','blocks':['A **program** is a list of instructions for a computer. The computer follows them one at a time, from the top line down.','Instructions written for a computer are called **code**. There are many languages for writing code. Fieldwork teaches **Python**, a language people use for working with data, building websites and automating everyday jobs.','When the computer follows your code, we say it **runs** the code. Anything the program shows you is its **output**.','Select Run to see this program’s output.'],'code':'print("Hello")\nprint("This program has two lines.")'},
  {'title':'Your first line','blocks':['`print` is an instruction that shows something as output. Put what you want to show inside its round brackets: `print( )`.','Words and sentences in code are called **text**. Text goes inside quote marks `" "`, so Python knows where it starts and ends. The quote marks aren’t shown in the output.','Numbers don’t need quote marks, and Python can do sums with them: `+` adds, `-` takes away, `*` multiplies and `/` divides.','Run this. Which line worked out a sum?'],'code':'print("Two weeks have")\nprint(7 * 2)\nprint("days")'},
  {'title':'When something goes wrong','blocks':['If Python can’t follow an instruction, it stops and shows an **error message**.','Errors are normal. Everyone who writes code sees them every day, and each one is a clue about what to fix. Your code isn’t lost: change one thing and run it again.','This program has a spelling mistake on line 2. Run it and look at what happens before the error.'],'code':'print("Start")\nprnt("Finish")','expectError':True,'after':['Line 1 ran, so `Start` was printed. Python stopped at line 2.']},
  {'title':'Reading an error message','blocks':['Fieldwork shows an error in two lines. The first says which line Python stopped on. The second is the last line of Python’s message, and it has two parts:',['**Before the colon** is the kind of error. `NameError` means Python met a name it doesn’t know, often a spelling mistake.','**After the colon**, Python explains, and sometimes suggests a fix: `Did you mean: \'print\'?`'],'Here’s a different mistake: a missing quote mark. Run it, then find the kind of error and the line.'],'code':'print("Ready)','expectError':True,'after':['`SyntaxError` means Python couldn’t read the line. “Unterminated string literal” means text that was started but never finished. Show full error opens Python’s whole message, where `^` marks where that text starts.']},
  {'title':'How Fieldwork works','blocks':['**Pip** is Fieldwork’s guide. Everything Pip says was written in advance by a person. No AI reads your code.','Each chapter has four steps: **Read**, **Try**, **Practise** and **Check**.',['**Stuck while practising?** Ask Pip for a **hint**; that’s what hints are for. Fieldwork notes it and brings the chapter back a little sooner.','**Reviews:** chapters you’ve practised come back after 1, 3, 7, 14 and 30 days, in **Today**, your daily practice page.','**Check** has no hints. Passing exercises without help, spread over at least a week, is how a chapter becomes **Retained**.'],'In `print`, commas show several things with a space between each.'],'code':'print("Reviews after", 1, 3, 7, 14, 30, "days")'}],
 'try':[
  {'title':'Make it yours','pip':'This line already works. Change `Fieldwork` to your own name, then select Run.','code':'print("Hello, Fieldwork")','original':'Hello, Fieldwork\n','done':'That’s your first edited program. Keep the quote marks around the text and you can print anything.','same':'Change the word between the quote marks, then select Run again.'},
  {'title':'Let Python do the sum','pip':'This prints how many minutes are in a day: 60 minutes, times 24 hours. Change `24` to `48` to get the minutes in two days.','code':'print(60 * 24)','original':'1440\n','expect':'2880\n','done':'Python did the sum before printing. You only changed one number.','changed':'The output changed. Try `48` to see the minutes in two days.','same':'Change `24` to `48`, then select Run again.'}]},
 'values':{'done':'These ideas come back in Today after a gap. Chapter 2 uses them to make decisions.','read':[
  {'title':'Giving a value a name','blocks':['A **value** is a single piece of data, such as the number `12` or the text `"Cardiology"`.','A **variable** is a name you give a value so you can use it again. You make one with `=`. In Python, `=` means “store the value on the right under the name on the left”.','After that, the name stands for its value. A name can’t contain spaces, so join words with an underscore: `weeks_waiting`.','Run this and compare the two lines of output.'],'code':'weeks_waiting = 12\nprint(weeks_waiting)\nprint(weeks_waiting + 1)'},
  {'title':'Doing sums with names','blocks':['You can use variables in a sum and store the answer in another variable. Python works out everything on the right of `=` first, then stores the result under the name on the left.','Dividing with `/` always gives a number with a decimal point, such as `25.0`, even when it divides exactly. That’s still twenty-five.','This works out what percentage of 240 people waited too long, if 60 of them did.'],'code':'total = 240\nlate = 60\npercentage = late / total * 100\nprint(percentage)'},
  {'title':'Text','blocks':['In Python, a piece of text is called a **string**: a string of characters, which means letters, digits, spaces and punctuation, between quote marks.','`+` joins two strings into one. It doesn’t add a space for you, so put the space inside the quote marks: `"Hello, "`.','`print` can also show several values separated by commas, as you saw in Chapter 0. It puts a space between each one.'],'code':'first_name = "Sam"\ngreeting = "Hello, " + first_name\nprint(greeting)\nprint("Weeks waiting:", 12)'},
  {'title':'Changing what a name holds','blocks':['You can give a variable a new value at any time; the old value is replaced.','Python follows lines in order, so what a name holds depends on which lines have already run. Line 2 below stores the value `waiting` has at that moment, `20`. Changing `waiting` on line 3 doesn’t reach back and change `previous`.','Predict the output, then run it.'],'code':'waiting = 20\nprevious = waiting\nwaiting = waiting - 5\nprint(previous, waiting)'},
  {'title':'Text that looks like a number','blocks':['`"18"` in quote marks is a string. To Python it’s just the characters 1 and 8, so `"18" + "2"` joins them into `"182"`.','`int( )` turns a string of digits into a whole number. (`int` is short for **integer**, which means a whole number.) After that, `+` adds.','If you use `+` with a string on one side and a number on the other, Python stops with a `TypeError`: it can’t join or add two different kinds of value.'],'code':'weeks_text = "18"\nprint(weeks_text + "2")\nprint(int(weeks_text) + 2)'}],
 'try':[
  {'title':'Change one number','pip':'This is the percentage example from 1.2. Change `late = 60` to `late = 30`. Before you run it, guess the new percentage.','code':'total = 240\nlate = 60\npercentage = late / total * 100\nprint(percentage)','original':'25.0\n','expect':'12.5\n','done':'Half as many people late, so half the percentage. Python recalculated everything from line 3 down.','changed':'The percentage changed. Try `late = 30` to compare with the original.','same':'Change `late = 60` to `late = 30`, then select Run again.'},
  {'title':'Change the name','pip':'Change `"Sam"` to your own name. Keep the quote marks.','code':'first_name = "Sam"\nprint("Hello, " + first_name)','original':'Hello, Sam\n','done':'The greeting changed because `first_name` now holds a different string. The second line didn’t change at all.','same':'Change `"Sam"` to your own name, then select Run again.'}]}}
# Chapter 2 opens with how its exercises are set up: Chapters 2 to 4 are written inside a
# function before Chapter 5 teaches functions, so Read and Try code may use def and return from
# here on. The other screens teach comparisons, if, elif and else, and, or and not, and None.
STEPS['decisions']={'done':'You can turn a rule into code and test what happens at its edge. Chapter 3 repeats steps with loops.','read':[
  {'title':'How the exercises are set up','blocks':['From this chapter on, most exercises start with a line that’s already written for you, like the first line below.','That line starts a **function**: a named set of steps. Your code goes underneath, indented by four spaces so Python knows it belongs to the function. In exercises, it replaces the placeholder `pass`.','The name in brackets, `hours` here, stands for the value the function is given. The checks give it several different values, so don’t set it yourself.','**`return`** hands the answer back and ends the function. Where earlier exercises printed an answer, these hand it back with `return`.'],'code':'def in_minutes(hours):\n    return hours * 60\n\nprint(in_minutes(2))\nprint(in_minutes(3))','after':['`in_minutes(2)` gives `hours` the value 2, so it hands back 120. Chapter 5 explains functions fully.']},
  {'title':'True or False','blocks':['A **comparison** asks a question about two values. Python answers **`True`** or **`False`**.','`<` means less than, `>` more than, `<=` at most, `>=` at least, `==` equal to and `!=` not equal to. Two equals signs compare; one gives a name a value.','The **edge** of a rule is the value where the answer changes. `> 30` leaves 30 out; `>= 30` lets it in.','Run this. Which comparisons let 30 in?'],'code':'speed = 30\nprint(speed > 30)\nprint(speed >= 30)\nprint(speed == 30)'},
  {'title':'Choosing what runs','blocks':['**`if`** runs its indented lines only when its comparison is `True`.','**`elif`** ("else if") is tested only when everything above it was `False`. **`else`** catches the rest. Only one of them runs.','`age <= 12` includes 12; `age < 12` doesn’t. Decide where the edge goes before you write the code.','Run it, then change `age` to 4 and to 13. Which ticket line runs each time?'],'code':'age = 12\nif age < 5:\n    ticket = "free"\nelif age <= 12:\n    ticket = "child"\nelse:\n    ticket = "adult"\nprint(ticket)','editable':True},
  {'title':'Combining conditions','blocks':['**`and`** is `True` only when both sides are `True`.','**`or`** is `True` when at least one side is `True`.','**`not`** flips `True` to `False`, and `False` to `True`.','Each side of `and` or `or` needs to be a whole question. To ask whether `day` is Saturday or Sunday, compare `day` with each one: `day == "Sat" or day == "Sun"`.'],'code':'raining = True\ncold = False\nprint(raining and cold)\nprint(raining or cold)\nprint(not raining)'},
  {'title':'When there’s no answer','blocks':['Sometimes a function has no sensible answer to give, such as sharing a bill between nobody.','**`None`** is Python’s value for “nothing here”. It isn’t 0, and it isn’t text.','A `return` early in a function ends it at once, so the lines below it don’t run. Check the awkward case first, then work out the answer.','In an `if`, `0`, `None` and empty text `""` all count as `False`. Other numbers, and text with anything in it, count as `True`.'],'code':'def share(bill, people):\n    if people == 0:\n        return None\n    return bill / people\n\nprint(share(60, 4))\nprint(share(60, 0))'}],
 'try':[
  {'title':'Change the value it’s given','pip':'Change the 2 in `in_minutes(2)` to 5, then select Run.','code':'def in_minutes(hours):\n    return hours * 60\n\nprint(in_minutes(2))\nprint(in_minutes(3))','original':'120\n180\n','expect':'300\n180\n','done':'The function didn’t change, only the value it was given. `hours` was 5 this time, so it handed back 300.','changed':'The output changed. Try `in_minutes(5)` to compare.','same':'Change the 2 in `in_minutes(2)` to 5, then select Run again.'},
  {'title':'Move the edge','pip':'On line 4, change `<=` to `<`. Before you run it, decide: does a 12-year-old still get a child ticket?','code':'age = 12\nif age < 5:\n    ticket = "free"\nelif age <= 12:\n    ticket = "child"\nelse:\n    ticket = "adult"\nprint(ticket)','original':'child\n','expect':'adult\n','done':'With `<`, 12 is left out of the child band, so the `else` line runs. One character moved the edge.','changed':'The output changed. Try changing only `<=` to `<` to compare.','same':'Change `<=` to `<` on line 4, then select Run again.'}]}
# Chapter 3 teaches lists only as far as loops need them: writing one, looping over it and
# adding to it. Positions, slices, len() and sum() come in Chapter 4.
STEPS['loops']={'done':'You can repeat a step for each value and build up a result as you go. Chapter 4 works with lists, dictionaries and other collections.','read':[
  {'title':'Doing something for each value','blocks':['A **list** holds several values in order, inside square brackets and separated by commas: `[14, 19, 11]`.','A **`for` loop** runs its indented lines once for each value in a list. Each time round, the name after `for` holds the next value.','Lines after the loop that aren’t indented run once, when the loop has finished.','Run this. How many times does the indented line run?'],'code':'temps = [14, 19, 11]\nfor temp in temps:\n    print(temp)\nprint("Done")'},
  {'title':'Keeping a running total','blocks':['To add up a list, start a total at 0 before the loop, then add each value to it inside the loop.','**`+=`** adds to what a name already holds: `total += 5` does the same as `total = total + 5`.','Set the total up before the loop: inside, it would go back to 0 every time round.','Print after the loop, to see the finished total.'],'code':'steps = [4200, 6100, 3800]\ntotal = 0\nfor walked in steps:\n    total += walked\nprint(total)'},
  {'title':'Collecting values','blocks':['A loop can also build a new list. Start with an empty list, `[]`, before the loop.','**`.append()`** adds a value to the end of a list. It goes after the list’s name, with a dot: `wet_days.append(mm)`.','Inside the loop, an `if` decides which values to keep. They stay in the order the loop met them.','This keeps the days with more than 5 mm of rain.'],'code':'rainfall = [0, 12, 3, 0, 8]\nwet_days = []\nfor mm in rainfall:\n    if mm > 5:\n        wet_days.append(mm)\nprint(wet_days)'},
  {'title':'Counting and positions','blocks':['**`range(start, stop)`** gives the whole numbers from `start` up to `stop`, leaving `stop` out. `range(1, 4)` gives 1, 2 and 3. To include a last number, stop one after it.','**`enumerate()`** gives each value in a list together with its **position**. Positions count from 0, so the first value is at position 0.','With `enumerate`, put two names after `for`, separated by a comma. The first holds the position, the second the value.'],'code':'for day in range(1, 4):\n    print("Day", day)\n\nqueue = ["Ada", "Ben", "Cal"]\nfor place, name in enumerate(queue):\n    print(place, name)'},
  {'title':'Repeating while something is true','blocks':['A **`while` loop** repeats its indented lines as long as its condition is `True`. Use it when you don’t know in advance how many times it needs to repeat.','Something inside the loop must change, so the condition becomes `False` in the end. If nothing changes, the loop never ends. Fieldwork stops code after 8 seconds, or sooner if you select Stop.','**`-=`** takes away from what a name holds, as `+=` adds.','How many weeks of saving £30 does it take to reach £100?'],'code':'savings = 0\nweeks = 0\nwhile savings < 100:\n    savings += 30\n    weeks += 1\nprint(weeks, savings)'},
  {'title':'Skipping a value','blocks':['**`continue`** skips the rest of the loop’s lines for the current value, and the loop moves on to the next one.','Data often has gaps. Here, `None` marks a reading that’s missing. To ask whether a value is `None`, use **`is None`**: `reading is None` is `True` only when `reading` holds `None`.','`0` counts as `False` in an `if`, but it’s a real reading. `is None` tells a missing value apart from 0.','Run this. Which readings are counted?'],'code':'readings = [5, None, 0, 7]\nrecorded = 0\nfor reading in readings:\n    if reading is None:\n        continue\n    recorded += 1\nprint(recorded)'}],
 'try':[
  {'title':'Change the limit','pip':'This counts the days with more than 5 mm of rain. On line 4, change the 5 to 2. Before you run it, guess the new count.','code':'rainfall = [0, 12, 3, 0, 8]\nwet_count = 0\nfor mm in rainfall:\n    if mm > 5:\n        wet_count += 1\nprint(wet_count)','original':'2\n','expect':'3\n','done':'With a lower limit, the 3 mm day counts too. Only the limit changed; the loop did the rest.','changed':'The count changed. Try a limit of 2 to compare.','same':'Change the 5 on line 4 to 2, then select Run again.'},
  {'title':'Include the last day','pip':'This should print Day 1 to Day 5, but it stops at Day 4. Change the stop number so Day 5 is printed too.','code':'for day in range(1, 5):\n    print("Day", day)','original':'Day 1\nDay 2\nDay 3\nDay 4\n','expect':'Day 1\nDay 2\nDay 3\nDay 4\nDay 5\n','done':'`range` leaves out its stop number, so to include 5 it has to stop at 6.','changed':'The output changed. To end at Day 5, the stop number needs to be one more than 5.','same':'Change the 5 in `range(1, 5)`, then select Run again.'}]}
for s in stages:
 if s['id'] in STEPS: s['steps']=STEPS[s['id']]
(root/'content.js').write_text('export const STAGES = '+json.dumps(stages,ensure_ascii=False)+';\nexport const TASKS = '+json.dumps(tasks,ensure_ascii=False)+';\nexport const DIAGNOSTIC = '+json.dumps(diag)+';\n')
print(len(stages),'stages;',len(tasks),'exercises;',len(diag),'diagnostic checkpoints')
